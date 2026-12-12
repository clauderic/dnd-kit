------------------------------ MODULE Movement ------------------------------
EXTENDS Naturals, Sequences

\* Three commands cover nested movement and an absolute write overtaking
\* a relative command behind a slow handler. Relative moves add 1 and each
\* absolute move sets a distinct value. "expected" is serial execution.
VARIABLES sequence, relative, prevented, inputs, writes, lastAbsolute, x, expected
vars == <<sequence, relative, prevented, inputs, writes, lastAbsolute, x, expected>>

Init ==
    /\ sequence = 0 /\ relative = {} /\ prevented = {}
    /\ inputs = <<>> /\ writes = <<>>
    /\ lastAbsolute = 0 /\ x = 0 /\ expected = 0

Issue(by, prevent) ==
    LET id == sequence + 1 IN
    /\ sequence < 3 /\ sequence' = id
    /\ relative' = IF by THEN relative \cup {id} ELSE relative
    /\ prevented' = IF prevent THEN prevented \cup {id} ELSE prevented
    /\ inputs' = IF by THEN Append(inputs, id) ELSE inputs
    /\ writes' = IF by /\ inputs # <<>> THEN writes ELSE Append(writes, id)
    /\ expected' = IF prevent THEN expected ELSE IF by THEN expected + 1 ELSE 10 * id
    /\ UNCHANGED <<lastAbsolute, x>>

Apply ==
    /\ writes # <<>>
    /\ LET id == Head(writes)
           skip == id \in prevented \/ id < lastAbsolute
       IN /\ x' = IF skip THEN x ELSE IF id \in relative THEN x + 1 ELSE 10 * id
          /\ lastAbsolute' = IF skip \/ id \in relative THEN lastAbsolute ELSE id
    /\ writes' = Tail(writes)
    /\ UNCHANGED <<sequence, relative, prevented, inputs, expected>>

\* A relative handler can settle at any point after its position write.
Release ==
    /\ inputs # <<>>
    /\ \A i \in 1..Len(writes) : writes[i] # Head(inputs)
    /\ inputs' = Tail(inputs)
    /\ writes' = IF Len(inputs) > 1 THEN Append(writes, inputs[2]) ELSE writes
    /\ UNCHANGED <<sequence, relative, prevented, lastAbsolute, x, expected>>

Settled == inputs = <<>> /\ writes = <<>>
Next ==
    \/ \E by, prevent \in BOOLEAN : Issue(by, prevent)
    \/ Apply \/ Release
    \/ sequence = 3 /\ Settled /\ UNCHANGED vars

SerialPosition == Settled => x = expected
=============================================================================
