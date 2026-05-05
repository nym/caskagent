-- Real whisky / rum expression names for every cask, with an optional cask
-- qualifier ("1st Fill Bourbon", "Oloroso Sherry", "Port Pipe", etc). The
-- expression is picked by `id % N`, the qualifier by `(id / 7) % M`, so the
-- two rotate at different cadences and produce a varied-looking inventory.
--
-- This supersedes V12's dunnage-only prestige rename — V13 covers everything.
--
-- Names are split by `kind` so a rum cask gets a rum brand and a whisky cask
-- gets a whisky brand. Cask qualifiers are common to both (rum aging in
-- ex-bourbon / ex-sherry is normal industry practice).

UPDATE asset SET title =
    CASE kind
        WHEN 'whisky' THEN
            (ARRAY[
                'Octomore', 'Ledaig', 'Lagavulin', 'Laphroaig', 'Ardbeg',
                'Caol Ila', 'Bowmore', 'Bruichladdich', 'Port Charlotte',
                'Talisker', 'Highland Park', 'Springbank', 'Hazelburn',
                'Longrow', 'Glenfarclas', 'Glenlivet', 'Macallan',
                'Glenmorangie', 'Aberlour', 'Cardhu', 'Glenfiddich',
                'Balvenie', 'Kavalan', 'Yamazaki', 'Hakushu', 'Hibiki',
                'Nikka Yoichi', 'Nikka Miyagikyo', 'Redbreast', 'Connemara',
                'Teeling', 'Mortlach', 'Strathisla', 'Old Pulteney',
                'Dalwhinnie', 'Tomatin', 'AnCnoc', 'Glenrothes', 'Speyburn',
                'Glen Grant', 'Tomintoul', 'Tamdhu', 'Cragganmore',
                'Glenburgie', 'Linkwood', 'Mannochmore', 'Inchgower',
                'Tormore', 'Tobermory', 'Bunnahabhain'
            ])[(id % 50) + 1]
        ELSE
            (ARRAY[
                'Appleton Estate', 'Hampden Estate', 'Long Pond',
                'Worthy Park', 'Monymusk', 'Foursquare', 'Plantation',
                'Diplomatico'
            ])[(id % 8) + 1]
    END
    || COALESCE(
        ' ' || (ARRAY[
            '1st Fill Bourbon',
            '2nd Fill Bourbon',
            'Refill Bourbon',
            '1st Fill Sherry',
            'Oloroso Sherry',
            'PX Sherry',
            'Port Pipe',
            'Madeira Cask',
            NULL,
            NULL,
            NULL,
            NULL
        ])[((id / 7) % 12) + 1],
        ''
    );
