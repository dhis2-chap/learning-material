// The names of the org units in the deck's snapshot: the 18 provinces of Laos. Chap's API gives org units by id only,
// so the names are copied from chap-core's public example data (`example_data/small_laos_data_with_polygons.geojson`),
// without the province number DHIS2 puts in front of each.
const PROVINCE_NAMES: Record<string, string> = {
    W6sNfkJcXGC: 'Vientiane Capital',
    YvLOmtTQD6b: 'Phongsali',
    XKGgynPS1WZ: 'Louangnamtha',
    rO2RVJWHpCe: 'Oudomxai',
    FRmrFTE63D0: 'Bokeo',
    MBZYTqkEgwf: 'Louangphabang',
    hdeC7uX9Cko: 'Houaphan',
    RdNV4tTRNEo: 'Xainyabouli',
    VWGSudnonm5: 'Xiangkhouang',
    quFXhkOJGB4: 'Vientiane',
    vBWtCmNNnCG: 'Bolikhamxai',
    c4HrGRJoarj: 'Khammouan',
    pFCZqWnXtoU: 'Savannakhet',
    TOgZ99Jv0bN: 'Salavan',
    dOhqCNenSjS: 'Xekong',
    sv6c7CpPcrc: 'Champasak',
    hRQsZhmvqgS: 'Attapu',
    K27JzTKmBKh: 'Xaisomboun',
};

/** The province's name, or its id when the snapshot has an org unit this list does not know. */
export const provinceName = (id: string) => PROVINCE_NAMES[id] ?? id;
