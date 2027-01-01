# dungnho.sh <file.ts> <ra.cjs> [thư mục awaken]
/home/user/QL2/node_modules/.bin/esbuild $1 --bundle --platform=node --format=cjs --alias:@aw=${3:-/home/user/QL2/src/features/entertainment/awaken} --loader:.webp=empty --define:import.meta.env.BASE_URL='"/"' --log-level=warning --outfile=$2
