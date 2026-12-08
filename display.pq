query hallway
use north@version n1 as statement
use south@version s2 as support
at [0,12)
link statement.cite to support.id
evidence support >= reviewed
select statement.statement, support.source
absence approved where statement.evidence == confirmed
