--------------------------- MODULE DropCompletion ---------------------------
EXTENDS Naturals

\* One keyboard scroll and one placement have been accepted. Another task
\* precedes the scroll in the shared frame. Render 2 can replace render 1.
VARIABLES phase, jobs, frame, locked, queued, applied, latest, committed
vars == <<phase, jobs, frame, locked, queued, applied, latest, committed>>

Init ==
    /\ phase = "dragging" /\ jobs = {"scroll", "placement"}
    /\ frame = "queued" /\ locked = TRUE
    /\ queued = "keyboard" /\ applied = "none"
    /\ latest = 1 /\ committed = 0

Release ==
    /\ phase = "dragging" /\ phase' = "draining"
    /\ UNCHANGED <<jobs, frame, locked, queued, applied, latest, committed>>

\* Even when a sensor is removed or AutoScroller is re-enabled, a competing
\* request (including one with no scrollable target) cannot take this slot.
Compete ==
    /\ phase \in {"dragging", "draining"} /\ frame # "done" /\ locked
    /\ locked' = FALSE
    /\ queued' \in IF "scroll" \in jobs THEN {queued} ELSE {"automatic", "none"}
    /\ UNCHANGED <<phase, jobs, frame, applied, latest, committed>>

Sibling ==
    /\ frame = "queued" /\ frame' \in {"ok", "threw"}
    /\ UNCHANGED <<phase, jobs, locked, queued, applied, latest, committed>>

Flush ==
    /\ frame \in {"ok", "threw"} /\ frame' = "done"
    /\ applied' = queued /\ jobs' = jobs \ {"scroll"}
    /\ UNCHANGED <<phase, locked, queued, latest, committed>>

Replace ==
    /\ latest = 1 /\ committed = 0 /\ latest' = 2
    /\ UNCHANGED <<phase, jobs, frame, locked, queued, applied, committed>>

Commit ==
    /\ committed < latest /\ committed' = committed + 1
    /\ UNCHANGED <<phase, jobs, frame, locked, queued, applied, latest>>

CompletePlacement ==
    /\ "placement" \in jobs /\ committed = latest
    /\ jobs' = jobs \ {"placement"}
    /\ UNCHANGED <<phase, frame, locked, queued, applied, latest, committed>>

Finish ==
    /\ phase = "draining" /\ jobs = {}
    /\ phase' = "ended" /\ locked' = FALSE
    /\ UNCHANGED <<jobs, frame, queued, applied, latest, committed>>

Cancel ==
    /\ phase \in {"dragging", "draining"}
    /\ phase' = "canceled" /\ jobs' = {} /\ queued' = "none" /\ locked' = FALSE
    /\ UNCHANGED <<frame, applied, latest, committed>>

Next ==
    \/ Release \/ Compete \/ Sibling \/ Flush \/ Replace \/ Commit
    \/ CompletePlacement \/ Finish \/ Cancel
    \/ phase \in {"ended", "canceled"} /\ UNCHANGED vars

FrameSettled == frame = "done" => "scroll" \notin jobs
FinalScroll == phase = "ended" => applied = "keyboard"
FinalLayout == phase # "canceled" /\ "placement" \notin jobs => committed = latest
=============================================================================
