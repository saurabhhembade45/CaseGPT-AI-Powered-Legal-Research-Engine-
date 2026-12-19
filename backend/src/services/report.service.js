import axios from "axios";

import prisma from "../config/db.js";

import AppError from "../utils/AppError.js";


const callReportAI = async (
    endpoint,
    data,
    options = {}
) => {

    if (!process.env.INTERNAL_SERVICE_KEY) {

        throw new AppError(
            "Internal authentication unavailable",
            503
        );

    }

    try {

        return await axios.post(

            `${process.env.AI_SERVICE_URL}/reports/${endpoint}`,

            data,

            {
                timeout: 240000,

                maxContentLength: 10 * 1024 * 1024,

                ...options,

                headers: {
                    "X-Internal-Key":
                        process.env.INTERNAL_SERVICE_KEY
                }
            }

        );

    } catch (error) {

        if (
            error.code === "ECONNABORTED" ||
            error.code === "ETIMEDOUT"
        ) {

            throw new AppError(
                "Report generation timed out",
                504
            );

        }

        if (error.response?.status === 404) {

            throw new AppError(
                "Legal document not found",
                404
            );

        }

        if (error.response?.status === 422) {

            throw new AppError(
                "Unable to generate supported report",
                422
            );

        }

        throw new AppError(
            "Report service unavailable",
            503
        );

    }

};


export const createReport = async (
    userId,
    request
) => {

    const response = await callReportAI(
        "generate",
        request
    );

    const result = response.data?.data;

    if (

        !response.data?.success ||

        typeof result?.title !== "string" ||

        !result?.content ||

        !Array.isArray(result.citations) ||

        !result.citations.length ||

        result.verification_status !==
            "source_metadata_validated"

    ) {

        throw new AppError(
            "Invalid research report response",
            502
        );

    }

    const report = await prisma.report.create({

        data: {

            userId,

            title: result.title,

            question: request.question,

            content: result.content,

            citations: result.citations,

            verificationStatus:
                result.verification_status

        }

    });

    return { report, comparison: result.comparison };
};


export const getReports = async (
    userId,
    skip = 0,
    take = 50
) => {

    const [data, total] = await Promise.all([

        prisma.report.findMany({

            where: { userId },

            select: {
                id: true,
                title: true,
                question: true,
                verificationStatus: true,
                createdAt: true
            },

            orderBy: [
                { createdAt: "desc" },
                { id: "desc" }
            ],

            skip,
            take

        }),

        prisma.report.count({
            where: { userId }
        })

    ]);

    return { data, total };
};


export const getReport = async (
    reportId,
    userId
) => {

    const report = await prisma.report.findFirst({

        where: {
            id: reportId,
            userId
        }

    });

    if (!report) {

        throw new AppError(
            "Report not found",
            404
        );

    }

    return report;

};


export const downloadReport = async (
    reportId,
    userId
) => {

    const report = await getReport(
        reportId,
        userId
    );

    const response = await callReportAI(

        "pdf",

        {
            title: report.title,

            question: report.question,

            content: report.content,

            citations: report.citations,

            verification_status:
                report.verificationStatus,

            created_at:
                report.createdAt.toISOString()
        },

        {
            responseType: "arraybuffer",

            timeout: 30000
        }

    );

    const buffer = Buffer.from(
        response.data
    );

    if (
        !response.headers["content-type"]
            ?.startsWith("application/pdf") ||

        buffer.subarray(0, 5).toString() !== "%PDF-"
    ) {

        throw new AppError(
            "Invalid PDF response",
            502
        );

    }

    // Recheck ownership before returning the PDF.

    await getReport(reportId, userId);

    return buffer;

};


export const deleteReport = async (
    reportId,
    userId
) => {

    const result = await prisma.report.deleteMany({

        where: {

            id: reportId,

            userId

        }

    });

    if (!result.count) {

        throw new AppError(
            "Report not found",
            404
        );

    }

};