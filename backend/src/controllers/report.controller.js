import * as reportService from "../services/report.service.js";


import { withComparison } from "./usage.controller.js";
import { runMetered } from "../services/usage.service.js";
import {
    getPagination,
    getPaginationMeta
} from "../utils/pagination.js";

export const create = async (req, res) => {
    const features = withComparison("reports")(req.body);
    const { data, usage } = await runMetered(req.user.id, features,
        () => reportService.createReport(req.user.id, req.body),
        result => result.comparison === false ? ["reports"] : features
    );
    res.status(201).json({
        success: true, message: "Research report generated", data: data.report, usage
    });
};

export const getAll = async (req, res, next) => {

    try {

        const { page, limit, skip, take } =
            getPagination(req.query, 50);

        const { data, total } =
            await reportService.getReports(
                req.user.id,
                skip,
                take
            );

        res.status(200).json({

            success: true,

            data,

            pagination: getPaginationMeta(
                page,
                limit,
                total
            )

        });

    } catch (error) {

        next(error);

    }

};


export const getById = async (req, res, next) => {

    try {

        const data = await reportService.getReport(
            req.params.id,
            req.user.id
        );

        res.status(200).json({

            success: true,

            data

        });

    } catch (error) {

        next(error);

    }

};


export const download = async (req, res, next) => {

    try {

        const buffer = await reportService.downloadReport(
            req.params.id,
            req.user.id
        );

        res.setHeader(
            "Content-Type",
            "application/pdf"
        );

        res.setHeader(

            "Content-Disposition",

            `attachment; filename="CaseGPT-${req.params.id}.pdf"`

        );

        res.setHeader(
            "Cache-Control",
            "no-store"
        );

        res.status(200).send(buffer);

    } catch (error) {

        next(error);

    }

};


export const remove = async (req, res, next) => {

    try {

        await reportService.deleteReport(
            req.params.id,
            req.user.id
        );

        res.status(200).json({

            success: true,

            message: "Report deleted successfully"

        });

    } catch (error) {

        next(error);

    }

};