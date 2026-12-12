import {
    registerUser,
    loginUser
} from "../services/auth.service.js";

export const register = async (req, res, next) => {
    try {
        const user = await registerUser(req.body);

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: user
        });

    } catch (error) {
        next(error);
    }
};

export const login = async (req, res, next) => {
    try {
        const data = await loginUser(req.body);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            data
        });

    } catch (error) {
        next(error);
    }
};

export const getMe = (req, res) => {
    return res.status(200).json({
        success: true,
        message: "User profile retrieved successfully",
        data: req.user
    });
}; 
