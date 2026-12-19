// Original drawing. Only the left half exists: the other one is its mirror around x = 100.

export const BODY_ZONES = [
  'chest', 'traps', 'upper-back', 'lats', 'erectors', 'front-delts', 'side-delts', 'rear-delts',
  'biceps', 'triceps', 'forearms', 'abs', 'obliques',
  'glutes', 'abductors', 'adductors', 'quads', 'hamstrings', 'calves', 'soleus',
] as const
export type BodyZone = (typeof BODY_ZONES)[number]

export interface Shape {
  zone: BodyZone
  d: string
}

/** Neutral body under the muscles. */
export const BASE: string[] = [
  'M100 12C90 12 84 20 84 31C84 41 91 51 100 51Z',
  'M100 46L91 46L91 58C88 66 76 70 64 73C54 78 52 90 56 104L62 130C64 150 66 165 66 180C61 195 56 206 56 222L100 234Z',
  'M66 73C51 73 42 84 42 99C41 118 37 132 33 148C29 166 26 184 24 199C20 208 19 220 24 227C30 232 35 224 37 212C42 194 49 176 53 158C58 142 62 120 64 104Z',
  'M56 214C53 240 55 270 62 297C57 317 60 342 66 364C68 380 69 392 66 400C58 407 55 415 64 416L83 416C86 406 83 392 83 380C88 356 91 330 87 304C93 280 99 252 100 226Z',
]

const SIDE_DELT = 'M61 75C50 76 44 86 43 98C43 104 47 108 51 106C51 94 54 84 61 75Z'
const UPPER_ARM = 'M53 110C47 113 44 124 42 136C42 144 47 147 51 142C56 132 60 120 60 108C58 111 55 111 53 110Z'
const FOREARM = 'M40 146C35 153 31 168 28 186C27 196 32 200 35 194C41 180 48 166 50 149C47 151 43 150 40 146Z'

export const FRONT: Shape[] = [
  { zone: 'traps', d: 'M90 59C87 67 78 71 70 74C79 75 89 76 98 79L98 68Z' },
  { zone: 'side-delts', d: SIDE_DELT },
  { zone: 'front-delts', d: 'M73 77C65 75 59 79 56 87C54 95 54 102 56 107C63 104 65 93 67 86Z' },
  { zone: 'chest', d: 'M98 82C90 78 79 77 72 82C66 90 65 103 72 111C82 117 93 115 98 108Z' },
  { zone: 'biceps', d: UPPER_ARM },
  { zone: 'forearms', d: FOREARM },
  { zone: 'abs', d: 'M98 115L98 132L83 132L82 120C88 120 94 118 98 115Z' },
  { zone: 'abs', d: 'M98 135L98 152L84 152L83 135Z' },
  { zone: 'abs', d: 'M98 155L98 172L85 172L84 155Z' },
  { zone: 'abs', d: 'M98 175L98 212C92 204 87 190 85 175Z' },
  { zone: 'obliques', d: 'M79 119C74 117 69 114 65 111C66 130 69 152 69 178C73 188 82 196 91 203C85 193 82 182 82 172Z' },
  { zone: 'abductors', d: 'M67 185C61 196 57 206 57 216C62 209 70 208 77 213C75 203 71 194 67 185Z' },
  { zone: 'quads', d: 'M62 215C57 238 59 268 65 290C70 298 80 298 84 288C87 264 85 238 79 218C73 210 66 210 62 215Z' },
  { zone: 'adductors', d: 'M81 206C88 228 90 252 88 276C94 258 98 240 98 220C92 217 86 212 81 206Z' },
  { zone: 'calves', d: 'M64 304C59 318 61 336 67 350C69 336 69 318 64 304Z' },
  { zone: 'calves', d: 'M86 306C91 322 88 340 82 354C80 338 81 320 86 306Z' },
]

export const BACK: Shape[] = [
  { zone: 'traps', d: 'M98 53L91 59C88 67 77 71 67 74C76 80 88 83 98 85Z' },
  { zone: 'side-delts', d: SIDE_DELT },
  { zone: 'rear-delts', d: 'M65 77C59 78 55 86 54 95C53 102 55 106 58 108C65 101 67 90 65 77Z' },
  { zone: 'upper-back', d: 'M98 88C87 86 76 83 69 79C69 91 68 100 65 107C76 109 90 115 98 124Z' },
  { zone: 'lats', d: 'M64 110C64 128 66 146 69 162C75 167 81 171 86 177C87 158 91 141 96 127C87 117 75 112 64 110Z' },
  { zone: 'erectors', d: 'M98 130C93 143 90 160 89 180C91 189 94 196 98 201Z' },
  { zone: 'triceps', d: UPPER_ARM },
  { zone: 'forearms', d: FOREARM },
  { zone: 'abductors', d: 'M69 168C64 184 58 198 57 213C64 203 74 197 88 196C85 185 78 175 69 168Z' },
  { zone: 'glutes', d: 'M98 206C88 197 71 200 61 212C57 222 58 232 64 236C76 243 91 240 98 230Z' },
  { zone: 'hamstrings', d: 'M61 240C59 260 61 278 66 294C72 300 81 299 85 292C90 276 95 258 96 240C86 247 72 247 61 240Z' },
  { zone: 'calves', d: 'M65 302C59 318 61 336 66 346C70 352 73 350 74 344L74 305C71 305 68 304 65 302Z' },
  { zone: 'calves', d: 'M77 305L77 346C79 352 83 350 85 344C90 330 90 314 86 300C83 303 80 305 77 305Z' },
  { zone: 'soleus', d: 'M66 353C68 366 70 378 71 390C74 394 78 394 80 390C82 378 84 366 86 352C82 358 70 358 66 353Z' },
]

export const isBodyZone = (value: string | undefined): value is BodyZone => BODY_ZONES.includes(value as BodyZone)
