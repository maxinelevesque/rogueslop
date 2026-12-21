import { classes } from '../src/saves.js'
import { simulate } from './simulate.mjs'

// Serial by design. Pass one or more seeds to reproduce a particular expedition.
const args = process.argv.slice(2).map(Number)
if (!args.every(Number.isSafeInteger)) throw Error('Expected integer seeds')
for (const seed of args.length ? args : [7, 41, 109]) {
  for (const { name } of classes) console.log(JSON.stringify(simulate(name, seed)))
}
