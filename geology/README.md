# GLiM — ATLAS LAB 3.3
Source: Hartmann and Moosdorf (2012), https://doi.org/10.1594/PANGAEA.788537
License reference: https://creativecommons.org/licenses/by/3.0/ (publication license discussed previously; not embedded in source ZIP).
Original ASCII raster converted to row-major uint8; -9999 mapped to 0, codes 1–16 unchanged. No resampling. Original class codes preserved.
Lookup: for -180 <= lon < 180 and -90 < lat <= 90, col=floor((lon+180)/0.5), row=floor((90-lat)/0.5); index=row*720+col. Outside bounds return no data. Code 15 (nd) is distinct from raster nodata 0.
Surface lithology, not a depth model.
