--------------------------- MODULE DragLifecycle ---------------------------
EXTENDS Naturals, FiniteSets

\* Two consecutive drags. Each owns two possible jobs (move or placement).
\* An old renderer and old jobs can finish in any order, even after restart.
VARIABLES phase, owner, source, renders, jobs, pending, holds, ends, canceled
vars == <<phase, owner, source, renders, jobs, pending, holds, ends, canceled>>
Tickets == {2 * owner, 2 * owner + 1}
Active == phase \in {"initializing", "dragging", "draining"}

Init ==
    /\ phase = "idle" /\ owner = 0 /\ source = 0
    /\ renders = {} /\ jobs = {} /\ pending = 0 /\ holds = {}
    /\ ends = 0 /\ canceled = FALSE

Start ==
    /\ phase = "idle" /\ owner < 2
    /\ owner' = owner + 1 /\ source' = owner + 1
    /\ phase' = "pending" /\ ends' = 0 /\ canceled' = FALSE
    /\ UNCHANGED <<renders, jobs, pending, holds>>

\* Reject a nested start before assigning the competing source.
CompetingStart ==
    /\ phase # "idle"
    /\ source' = source
    /\ UNCHANGED <<phase, owner, renders, jobs, pending, holds, ends, canceled>>

BeforeStart(allowed) ==
    /\ phase = "pending"
    /\ phase' = IF allowed THEN "initializing" ELSE "idle"
    /\ renders' = IF allowed THEN renders \cup {owner} ELSE renders
    /\ UNCHANGED <<owner, source, jobs, pending, holds, ends, canceled>>

Render(id) ==
    /\ id \in renders
    /\ renders' = renders \ {id}
    /\ phase' = IF id = owner /\ phase = "initializing" THEN "dragging" ELSE phase
    /\ UNCHANGED <<owner, source, jobs, pending, holds, ends, canceled>>

Accept(id) ==
    /\ phase = "dragging" \/ (phase = "draining" /\ id = 2 * owner + 1)
    /\ id \in Tickets \ jobs
    /\ jobs' = jobs \cup {id} /\ pending' = pending + 1
    /\ UNCHANGED <<owner, source, phase, renders, holds, ends, canceled>>

Complete(id) ==
    /\ id \in jobs /\ jobs' = jobs \ {id}
    /\ pending' = IF Active /\ id \in Tickets THEN pending - 1 ELSE pending
    /\ UNCHANGED <<owner, source, phase, renders, holds, ends, canceled>>

Stop ==
    /\ phase \in {"initializing", "dragging"}
    /\ phase' = "draining"
    /\ UNCHANGED <<owner, source, renders, jobs, pending, holds, ends, canceled>>

\* Cancellation (including external abort or render failure) skips the drain.
\* A normal drop rechecks pending after the last collision placement.
Finish(cancel) ==
    /\ IF cancel THEN Active ELSE phase = "draining" /\ pending = 0
    /\ phase' = "finishing" /\ canceled' = cancel /\ pending' = 0
    /\ UNCHANGED <<owner, source, renders, jobs, ends, holds>>

\* An abort listener or cancellation effect can destroy the manager before
\* dispatch. The old stack can still return, but it no longer owns a source.
Destroy ==
    /\ phase = "finishing" /\ phase' = "destroyed" /\ source' = 0
    /\ UNCHANGED <<owner, renders, jobs, pending, holds, ends, canceled>>

NotifyEnd ==
    /\ phase \in {"finishing", "destroyed"} /\ source = owner
    /\ phase' = "ended" /\ ends' = ends + 1 /\ holds' \in SUBSET {1, 2}
    /\ UNCHANGED <<owner, source, renders, jobs, pending, canceled>>

Resume(id) ==
    /\ id \in holds /\ holds' = holds \ {id}
    /\ UNCHANGED <<owner, source, phase, renders, jobs, pending, ends, canceled>>

Drop ==
    /\ phase = "ended" /\ holds = {} /\ phase' = "dropped"
    /\ UNCHANGED <<owner, source, renders, jobs, pending, holds, ends, canceled>>

\* A suspension can abort or a final render can fail before animation.
Cleanup ==
    /\ phase \in {"ended", "dropped"}
    /\ phase' = "idle" /\ holds' = {}
    /\ UNCHANGED <<owner, source, renders, jobs, pending, ends, canceled>>

Next ==
    \/ Start \/ CompetingStart \/ Stop \/ Destroy \/ NotifyEnd \/ Drop \/ Cleanup
    \/ \E ok \in BOOLEAN : BeforeStart(ok) \/ Finish(ok)
    \/ \E id \in renders : Render(id)
    \/ \E id \in Tickets : Accept(id)
    \/ \E id \in jobs : Complete(id)
    \/ \E id \in holds : Resume(id)
    \/ (phase = "destroyed" \/ (phase = "idle" /\ owner = 2)) /\ UNCHANGED vars

SourceOwned == IF phase = "destroyed" THEN source = 0 ELSE source = owner
EndOnce == ends <= 1 /\ (Active => ends = 0)
DrainBeforeEnd == (phase \in {"ended", "dropped"} /\ ~canceled) => jobs \cap Tickets = {}
CountOwnedJobs == pending = (IF Active THEN Cardinality(jobs \cap Tickets) ELSE 0)
NoLateStart == phase = "dragging" => owner \notin renders
WaitForAll == holds # {} => phase = "ended"
=============================================================================
