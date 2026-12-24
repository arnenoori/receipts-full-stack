// @ts-nocheck
import Real from '../node_modules/openai/index.mjs'
export default class OpenAI extends Real { constructor(o={}){ super({...o,baseURL:'http://localhost:4999/v1'}) } }
