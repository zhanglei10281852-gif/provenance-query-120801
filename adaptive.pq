query authorized-borrowing
use gatehouse@version g5 as gate
use anchor@version a12 as official
point gate.id == gate/early
follow gate.next with limit 1 for preview
publish official.id == claimed if linked.formalLink == gate.requiredProof
absence gate.flag == withdrawn at [0,3)
select official.statement
