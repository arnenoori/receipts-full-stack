import { drizzle } from 'drizzle-orm/mysql2'
import mysql from 'mysql2'
import * as schema from './schema'
const g=globalThis as any
g.__pool ??= mysql.createPool({uri:process.env.RIG_DB})
export const db = drizzle(g.__pool,{schema,mode:'planetscale',logger:!!process.env.RIG_LOG}) as any as import('drizzle-orm/planetscale-serverless').PlanetScaleDatabase<typeof schema>
