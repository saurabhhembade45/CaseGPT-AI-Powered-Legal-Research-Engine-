import axios from "axios";
import AppError from "../utils/AppError.js";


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

            timeout: 120000
        });

        if (!response.data?.success) {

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


export const getDocuments = (documentType) => {

    return requestAI(
        "GET",
        "documents",
        undefined,
        { document_type: documentType }
    );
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


export const summarizeDocument = (data) => {

    return requestAI(
        "POST",
        "summarize",
        data
    );
};


export const compareCases = (data) => {

    return requestAI(
        "POST",
        "compare",
        data
    );
};