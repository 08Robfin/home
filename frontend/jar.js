// Use the same unit for balance and goal (Home uses integer minor units).
// Only computed coordinates and trusted SVG literals enter the markup.
export function jarLevel(balance, goal) {
  if (!Number.isSafeInteger(balance) || !Number.isSafeInteger(goal) || goal <= 0) {
    throw new RangeError('Expected a safe integer balance and a positive integer goal')
  }
  return Math.max(0, Math.min(1, balance / goal))
}

export function fundJar(balance, goal) {
  const level = jarLevel(balance, goal)
  const count = level === 0 ? 0 : level === 1 ? 30 : 1 + Math.floor(level * 29)
  const stack = (x, y, tone) => `<g transform="translate(${x} ${y})">
    <rect x="-24" y="-5" width="48" height="12" rx="6" fill="#AC5428"/>
    <rect x="-24" y="-7" width="48" height="11" rx="5" fill="${tone}"/>
    <path d="M-15 0v2m6-2v2m23-2v2" stroke="#FFE493" stroke-width="3" stroke-linecap="round"/>
    <ellipse cy="-4" rx="22" ry="3.5" fill="#FFDF79"/>
  </g>`
  const gold = (x,y,s,angle) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">
    <circle cy="3" r="22" fill="#A14D2A"/><circle r="22" fill="#FFCD50"/>
    <circle r="16" fill="#E59228"/><circle cy="2" r="14" fill="#FFB536"/>
    <path d="M-14-10Q-8-18 1-17" fill="none" stroke="#FFF2B6" stroke-width="4" stroke-linecap="round"/>
    <circle r="6" fill="#BB6726"/><circle cy="2" r="4" fill="#8C4A2F"/>
    <path d="M-11 0h1m9-11h2m9 11h1M-1 11h2" stroke="#FFEB96" stroke-width="3" stroke-linecap="round"/>
  </g>`
  let money = ''
  for (const [i,x] of [80,54,106].entries()) {
    for (let n=i; n<count; n+=3) {
      const row = Math.floor(n/3)
      const top = row === 9
      const dx = top ? (80-x)*.4 : ((row*3+i*2)%5)-2
      money += stack(x+dx, 125-row*8-(i===0 ? 3 : 0), (row+i)%2 ? '#FFB737' : '#F19929')
    }
  }
  if (count>=4) money += gold(58,111,.93,-18)
  if (count>=11) money += gold(104,100,.86,22)
  if (count>=19) money += gold(80,81,.99,-16)
  if (count>=26) money += gold(53,70,.76,15)
  const sparkle = (x,y,size) => `<path transform="translate(${x} ${y}) scale(${size})" d="M0-13Q2-2 11 0Q2 2 0 13Q-2 2-11 0Q-2-2 0-13" fill="#FFC34B"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" aria-hidden="true" focusable="false">
  <g transform="rotate(10 80 80)">
    <path fill="#377E80" d="M40 26h80v15q20 9 20 30v48q0 28-28 28H48q-28 0-28-28V71q0-21 20-30Z"/>
    <path fill="#91D4D0" d="M40 26h80v12q20 9 20 29v47q0 27-28 27H48q-28 0-28-27V67q0-20 20-29Z"/>
    <path fill="#E2F9F3" d="M48 34h64v9q21 8 21 26v44q0 20-20 20H47q-20 0-20-20V69q0-18 21-26Z"/>
    <ellipse cx="80" cy="123" rx="47" ry="9" fill="#B4E5DF"/>
    ${money}
    <path d="M33 82V69q0-13 14-19M33 94v8" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".87"/>
    <path d="M128 79v32q0 14-13 16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".58"/>
    <rect x="33" y="14" width="94" height="25" rx="9" fill="#174D40"/>
    <rect x="33" y="10" width="94" height="22" rx="8" fill="#3AB384"/>
    <path d="M44 17h33" stroke="#A9EFD0" stroke-width="5" stroke-linecap="round"/>
    <path d="M93 19v6m10-6v6m10-6v6" stroke="#227755" stroke-width="4" stroke-linecap="round"/>
  </g>
  ${level>=.5?sparkle(22,39,.85):''}${level===1?sparkle(144,53,1)+sparkle(13,57,.45):''}
</svg>`
}
