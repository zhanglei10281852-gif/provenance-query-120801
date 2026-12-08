query disputed-case
use registry@version r5 as start
use central@version c5 as catalog
use annex@version a4 as archive
at [0,4)
scan start.bucket south or north
link start.mention to catalog.id or archive.id under start.sourceHint
follow original.next with limit 4
publish original.evidence == confirmed
preview original.evidence >= reviewed
absence start.evidence == withdrawn from start
select start.id, original.text
