---------------------------- MODULE Placement ----------------------------
\* A pointer move has selected B and the user has released the pointer.
\* Its handler can shift C under the pointer while B's dragover is pending.
\* A sortable may explicitly target the source to acknowledge a reorder.
VARIABLES jobs, hit, target, receipt, consumed, ended
vars == <<jobs, hit, target, receipt, consumed, ended>>

Init ==
    /\ jobs = {"move", "placement"}
    /\ hit = "B" /\ target \in {"B", "source"}
    /\ receipt = TRUE /\ consumed = "B" /\ ended = FALSE

Layout ==
    /\ "move" \in jobs /\ hit = "B" /\ hit' = "C"
    /\ UNCHANGED <<jobs, target, receipt, consumed, ended>>

\* A completed placement normally consumes the layout produced by that
\* placement. A concurrent move can invalidate that assumption.
FinishPlacement ==
    /\ "placement" \in jobs /\ jobs' = jobs \ {"placement"}
    /\ consumed' = IF receipt THEN hit ELSE consumed
    /\ UNCHANGED <<hit, target, receipt, ended>>

FinishMove ==
    /\ "move" \in jobs /\ jobs' = jobs \ {"move"}
    /\ LET recheck == target # "source" /\ target # hit
       IN /\ receipt' = ~recheck
          /\ consumed' = IF recheck THEN "none" ELSE consumed
    /\ UNCHANGED <<hit, target, ended>>

Reconcile ==
    /\ "placement" \notin jobs /\ consumed # hit
    /\ target' = hit /\ consumed' = hit
    /\ UNCHANGED <<jobs, hit, receipt, ended>>

End ==
    /\ jobs = {} /\ consumed = hit /\ ended' = TRUE
    /\ UNCHANGED <<jobs, hit, target, receipt, consumed>>

Next == Layout \/ FinishMove \/ FinishPlacement \/ Reconcile \/ End
FinalTarget == ended => target \in {hit, "source"}
=============================================================================
