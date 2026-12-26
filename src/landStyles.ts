export const LAND_STYLES = {
  meadow: { name: 'Quiet meadow', sky: '#ECF1E3', top: '#C9D8B9', edge: '#A0B58D', shadow: '#B0C59E', ink: '#203D32', accent: '#769C70', detail: 'M126 184 Q174 161 214 184 T309 185 L284 200 Q240 179 204 199 T126 184Z' },
  autumn: { name: 'Amber clearing', sky: '#F9EEE1', top: '#E6C48E', edge: '#B98D61', shadow: '#CBA66F', ink: '#67462D', accent: '#C57D44', detail: 'M151 173 l9 -8 7 10 -9 8Z M253 164 l12 -6 4 12 -12 6Z M220 247 l10 -8 8 11 -11 6Z M317 199 l9 -5 5 9 -10 5Z' },
  winter: { name: 'Silver snowfield', sky: '#EDF3F7', top: '#E3EDF1', edge: '#ABBFCB', shadow: '#C4D6DF', ink: '#304F62', accent: '#FAFDFE', detail: 'M68 192 Q128 160 198 176 T374 195 L330 216 Q247 181 177 207 T68 192Z' },
  desert: { name: 'Sandy oasis', sky: '#FBF2E3', top: '#E8D1A3', edge: '#C5A474', shadow: '#D6B988', ink: '#705735', accent: '#B4C8AD', detail: 'M168 209 Q209 181 261 210 Q281 227 248 239 Q197 246 168 209Z' },
  coast: { name: 'Tidal island', sky: '#E7F2F2', top: '#CFE2C9', edge: '#91B4AC', shadow: '#B1CDBA', ink: '#28565B', accent: '#8EC1C7', detail: 'M66 192 Q128 173 164 196 Q201 219 231 209 Q281 187 334 216 L220 285Z' },
  night: { name: 'Moonlit grove', sky: '#263F4C', top: '#6D8E83', edge: '#4B6B69', shadow: '#597C70', ink: '#EDF4E5', accent: '#9BBBA0', detail: 'M130 189 Q170 175 210 192 T309 192 L279 207 Q237 192 202 208 T130 189Z' },
} as const;
export type LandStyle = keyof typeof LAND_STYLES;
export const validLandStyle = (value: unknown): value is LandStyle => typeof value === 'string' && Object.hasOwn(LAND_STYLES, value);
