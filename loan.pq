query assembly
use directory@version d2 as entry
use library@version lib4 as original
at [0,4)
link entry.cite to original.id
publish entry.role == formal and original.evidence >= confirmed
preview entry.role == preview and original.evidence >= reviewed
absence entry.role == withdrawn from entry
select entry.value, original.text
