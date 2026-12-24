#!/bin/zsh
# setup.sh <src repo> <dest>: a copy of the app with sign-in, database and OpenAI swapped for local stand-ins
set -e
SRC=$1; D=$2; R=${0:A:h}
mkdir -p $D
rsync -a --delete --exclude .git --exclude node_modules --exclude .next --exclude backend-old --exclude cypress --exclude tests --exclude cypress.config.ts $SRC/ $D/
[ -d $D/node_modules ] || cp -a $SRC/node_modules $D/node_modules
[ -d $D/node_modules/mysql2 ] || (cd $D && npm i --no-save --legacy-peer-deps mysql2@3.11.0 >/dev/null 2>&1)
mkdir -p $D/rig; cp $R/clerk.tsx $D/rig/clerk-client.tsx; cp $R/clerk-index.ts $D/rig/clerk.ts; cp $R/clerk-mw.ts $R/openai.ts $D/rig/
cp $R/db.ts $D/server/db/index.ts
for f in $(grep -rlE "@clerk/nextjs'" $D/app $D/components $D/server $D/lib); do if head -1 $f | grep -q 'use client'; then sed -i "s#'@clerk/nextjs'#'@/rig/clerk-client'#" $f; else sed -i "s#'@clerk/nextjs'#'@/rig/clerk'#" $f; fi; done
sed -i "s#'@clerk/nextjs'#'@/rig/clerk-mw'#" $D/middleware.ts
sed -i "s#from 'openai'#from '@/rig/openai'#" $D/app/api/chat/route.ts $D/server/api/routers/receipts.ts
sed -i "s#^export const runtime = 'edge'##" $D/app/api/chat/route.ts
cat >> $D/next.config.js <<'X'
nextConfig.images.remotePatterns.push({protocol:'http',hostname:'localhost',port:'4999',pathname:'/**'})
nextConfig.typescript={ignoreBuildErrors:true}
nextConfig.experimental={...nextConfig.experimental,serverComponentsExternalPackages:['mysql2']}
X
