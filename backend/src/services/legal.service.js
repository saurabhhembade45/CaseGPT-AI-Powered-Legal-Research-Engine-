import axios from "axios";
import { getDocument } from "./document.service.js";
import AppError from "../utils/AppError.js";
import { getCache, setCache } from "./cache.service.js";


const requestAI = async (
    method,
    endpoint,
    data = undefined,
    params = undefined
) => {

    try {

        const response = await axios({
            method,

            url: `${process.env.AI_SERVICE_URL}/legal/${endpoint}`,

            data,

            params,

            headers: {
                "X-Internal-Key": process.env.INTERNAL_SERVICE_KEY
            },

            timeout: 120000
        });

        if (!response.data?.success || response.data.data == null) {

            throw new AppError(
                "Invalid AI service response",
                502
            );
        }

        return response.data.data;

    } catch (error) {

        if (error.isOperational) {
            throw error;
        }

        if (
            error.code === "ECONNABORTED" ||
            error.code === "ETIMEDOUT"
        ) {

            throw new AppError(
                "AI request timed out",
                504
            );
        }

        if (error.response?.status === 404) {

            throw new AppError(
                "Legal document not found",
                404
            );
        }

        if (
            [400, 422].includes(
                error.response?.status
            )
        ) {

            throw new AppError(
                "Invalid legal research request",
                400
            );
        }

        throw new AppError(
            "Legal research service unavailable",
            503
        );
    }
};


// Get public legal documents with Redis caching
export const getDocuments = async (documentType) => {

    const cacheKey =
        `casegpt:public:library:v1:${documentType || "all"}`;

    const cachedData = await getCache(cacheKey);

    if (cachedData !== null) {

        console.log(`[Redis] Cache HIT: ${cacheKey}`);

        return cachedData;
    }

    console.log(`[Redis] Cache MISS: ${cacheKey}`);

    const documents = await requestAI(
        "GET",
        "documents",
        undefined,
        { document_type: documentType }
    );

    // Cache public documents for 5 minutes
    await setCache(cacheKey, documents, 300);

    return documents;
};


export const findProvisions = (data) => {

    return requestAI(
        "POST",
        "provisions",
        data
    );
};


export const findSimilarCases = (data) => {

    return requestAI(
        "POST",
        "similar-cases",
        data
    );
};


async function analyze(endpoint, data, userId) {

    // Validated analysis bodies contain only
    // library hashes or private UUIDs.

    const privateIds = Object.values(data).filter(
        id => id.length === 36
    );

    if (!privateIds.length) {

        return requestAI(
            "POST",
            endpoint,
            data
        );
    }

    if (!userId) {

        throw new AppError(
            "Authentication required",
            401
        );
    }

    async function checkAccess() {

        await Promise.all(
            privateIds.map(async id => {

                const document = await getDocument(
                    id,
                    userId
                );

                if (document.status !== "READY") {

                    throw new AppError(
                        "Document is not ready",
                        409
                    );
                }
            })
        );
    }

    await checkAccess();

    const result = await requestAI(
        "POST",
        endpoint,
        {
            ...data,
            user_id: userId
        }
    );

    // A PDF can be deleted while the model
    // is generating a response.

    await checkAccess();

    return result;
}


export const summarizeDocument = (data, userId) => {

    return analyze(
        "summarize",
        data,
        userId
    );
};


export const compareCases = (data, userId) => {

    return analyze(
        "compare",
        data,
        userId
    );
};