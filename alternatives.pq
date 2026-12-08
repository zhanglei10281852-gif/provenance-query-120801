query main-hall
use catalogue@version original6 as registry
use shadow@version original6 as duplicate
use source@version s2 as archive
at [0,3)
publish registry.id == true-record and archive.scope == formal
preview registry.id == paper or duplicate.id == public-reel
follow entry.next with limit 3
absence registry.note == withdrawn from registry
select entry.id, archive.text
