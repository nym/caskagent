-- Casks stored in dunnage are the traditional, expensive-to-store stock —
-- typically heritage / reserve / single-cask bottlings. Rename them so the
-- titles match what would actually live in a dunnage warehouse, instead of
-- the generic "Cask #N" placeholder.
--
-- Format: "{distillery} {vintage} {label}" with the label rotated by id so
-- the warehouse view reads as a varied collection of prestige stock rather
-- than a wall of identical names. Vintage-less casks fall back to the
-- distillery + label (the leading "  " case can't trigger because every
-- seeded cask has a vintage).

UPDATE asset a
SET title = d.name
    || COALESCE(' ' || a.vintage, '')
    || ' '
    || (ARRAY[
        'Heritage Cask',
        'Reserve',
        'Single Cask',
        'Vintage Reserve',
        'Heritage Reserve'
       ])[(a.id % 5) + 1]
FROM location l, distillery d
WHERE l.asset_id = a.id
  AND l.storage_type = 'dunnage'
  AND d.id = a.distillery_id;
