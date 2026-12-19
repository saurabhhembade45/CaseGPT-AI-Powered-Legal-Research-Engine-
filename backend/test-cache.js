import {
    getCache,
    setCache,
    deleteCache
} from "./src/services/cache.service.js";

import redis from "./src/config/redis.config.js";

async function testCache() {
    try {
        const key = "casegpt:test:library";

        const data = {
            title: "Indian Contract Act, 1872",
            type: "Act"
        };

        await setCache(key, data, 60);

        console.log("Cached data:", await getCache(key));

        await deleteCache(key);

        console.log("After deletion:", await getCache(key));

    } finally {
        redis.disconnect();
    }
}

testCache();