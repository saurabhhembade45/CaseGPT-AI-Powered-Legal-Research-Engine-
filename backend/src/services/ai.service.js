import axios from "axios";

export const checkAIHealth = async () => {
    const response = await axios.get(
        `${process.env.AI_SERVICE_URL}/health`,
        {
            timeout: 5000
        }
    );

    return response.data;
};