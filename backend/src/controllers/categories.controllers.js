import { eq, lt, gte, ne } from 'drizzle-orm';
import cloudinary from "../lib/cloudinary.lib.js";
import { db } from "../db/index.ts";
import { primaryCategoriesTable, secondaryCategoriesTable, terciaryCategoriesTable } from "../db/schema/products.schema.ts";

const UPLOADER_OPTIONS = {
    resource_type: "image",
    folder: "3D Print Shop/Categories",
    transformation: [{ fetch_format: "auto" }, { quality: "auto" }, { force_strip: true }]
};

// Function to format the categories data into a compressed nested structure for frontend use
function formatCategories(categories) {
    const formattedResult = {};
    categories.forEach((category) => {
        if (!formattedResult[category.primary_categories.id]) {
            formattedResult[category.primary_categories.id] = {
                name: category.primary_categories.name,
                image_url: category.primary_categories.image_url,
                image_public_id: category.primary_categories.image_public_id,
                subcategories: {}
            }
        }
        if (category.secondary_categories && !formattedResult[category.primary_categories.id].subcategories[category.secondary_categories.id]) {
            formattedResult[category.primary_categories.id] = {
                ...formattedResult[category.primary_categories.id],
                subcategories: {
                    ...formattedResult[category.primary_categories.id].subcategories,
                    [category.secondary_categories.id]: {
                        name: category.secondary_categories.name,
                        image_url: category.secondary_categories.image_url,
                        image_public_id: category.secondary_categories.image_public_id,
                        subcategories: {}
                    }
                }
            }
        }
        if (category.terciary_categories) {
            formattedResult[category.primary_categories.id].subcategories[category.secondary_categories.id] = {
                name: formattedResult[category.primary_categories.id].subcategories[category.secondary_categories.id].name,
                image_url: formattedResult[category.primary_categories.id].subcategories[category.secondary_categories.id].image_url,
                subcategories: {
                    ...formattedResult[category.primary_categories.id].subcategories[category.secondary_categories.id].subcategories,
                    [category.terciary_categories.id]: {
                        name: category.terciary_categories.name,
                        image_url: category.terciary_categories.image_url,
                        image_public_id: category.terciary_categories.image_public_id
                    }
                }
            }
        }

    })
    return formattedResult;
}

export const getAllCategories = async (req, res) => {
    try {
        const result = await db.select().from(primaryCategoriesTable).leftJoin(secondaryCategoriesTable, eq(primaryCategoriesTable.id, secondaryCategoriesTable.primary_id)).leftJoin(terciaryCategoriesTable, eq(secondaryCategoriesTable.id, terciaryCategoriesTable.secondary_id));
        const formattedCategories = formatCategories(result);
        return res.status(200).json({ success: true, data: formattedCategories });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
}

export const createPrimaryCategory = async (req, res) => {
    const { name, image } = req.body;
    if (!name || !image) {
        return res.status(400).json({ success: false, message: "Missing required fields" });
    }
    const newCategory = { name, image_url: "", image_public_id: "" };
    try {
        if (image !== "") {
            const url = await cloudinary.uploader.upload(image, UPLOADER_OPTIONS);
            newCategory.image_url = url.secure_url;
            newCategory.image_public_id = url.public_id;
        }
        const result = await db.insert(primaryCategoriesTable).values(newCategory).returning();
        return res.status(201).json({ success: true, data: { id: result[0].id, name: result[0].name, image_url: result[0].image_url } });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const updatePrimaryCategory = async (req, res) => {
    const { id } = req.params;
    const { name, image } = req.body;
    if (!name || !image) {
        return res.status(400).json({ success: false, message: "Missing required fields" });
    }
    const updatedCategory = { name, image_url: "", image_public_id: "" };
    try {
        //Get previous data
        const prevData = await db.select().from(primaryCategoriesTable).where(eq(primaryCategoriesTable.id, id));
        //Check if there is a new image sent, if so, delete the previous one
        if (image !== prevData[0].image_url) {
            await cloudinary.uploader.destroy(prevData[0].image_public_id);
            //Upload new image if any
            if (image === "") {
                updatedCategory.image_url = "";
                updatedCategory.image_public_id = "";
            } else {
                const url = await cloudinary.uploader.upload(image, UPLOADER_OPTIONS);
                updatedCategory.image_url = url.secure_url;
                updatedCategory.image_public_id = url.public_id;
            }
        } else {
            updatedCategory.image_url = prevData[0].image_url;
            updatedCategory.image_public_id = prevData[0].image_public_id;
        }
        const result = await db.update(primaryCategoriesTable).set(updatedCategory).where(eq(primaryCategoriesTable.id, id)).returning();
        return res.status(200).json({ success: true, data: { id: result[0].id, name: result[0].name, image_url: result[0].image_url } });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
}

export const deletePrimaryCategory = async (req, res) => {
    const { id } = req.params;
    try {
        const prevEntry = await db.select().from(primaryCategoriesTable).where(eq(primaryCategoriesTable.id, id));
        await cloudinary.uploader.destroy(prevEntry[0].image_public_id);
        await db.delete(primaryCategoriesTable).where(eq(primaryCategoriesTable.id, id));
        return res.sendStatus(204);
    } catch (error) {
        if (error.cause.detail.includes("secondary_categories")) {
            return res.status(409).json({ success: false, message: "Cannot delete category with associated subcategories" });
        } else if (error.cause.detail.includes("models")) {
            return res.status(409).json({ success: false, message: "Cannot delete category with associated products" });
        }
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
}

export const createSecondaryCategory = async (req, res) => {
    const { name, image, parent_id } = req.body;
    if (!name || !image || !parent_id) {
        return res.status(400).json({ success: false, message: "Missing required fields" });
    }
    const newCategory = { name, image_url: "", image_public_id: "", primary_id: parent_id };
    try {
        if (image !== "") {
            const url = await cloudinary.uploader.upload(image, UPLOADER_OPTIONS);
            newCategory.image_url = url.secure_url;
            newCategory.image_public_id = url.public_id;
        }
        const result = await db.insert(secondaryCategoriesTable).values(newCategory).returning();
        return res.status(201).json({ success: true, data: { id: result[0].id, name: result[0].name, image_url: result[0].image_url, primary_id: result[0].primary_id } });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
}

export const updateSecondaryCategory = async (req, res) => {
    const { id } = req.params;
    const { name, image } = req.body;
    if (!name || !image) {
        return res.status(400).json({ success: false, message: "Missing required fields" });
    }
    const updatedCategory = { name, image_url: "" };
    try {
        //Get previous data
        const prevData = await db.select().from(secondaryCategoriesTable).where(eq(secondaryCategoriesTable.id, id));
        //Check if there is a new image sent, if so, delete the previous one
        if (image !== prevData[0].image_url) {
            await cloudinary.uploader.destroy(prevData[0].image_public_id);
            //Upload new image if any
            if (image === "") {
                updatedCategory.image_url = "";
                updatedCategory.image_public_id = "";
            } else {
                const url = await cloudinary.uploader.upload(image, UPLOADER_OPTIONS);
                updatedCategory.image_url = url.secure_url;
                updatedCategory.image_public_id = url.public_id;
            }
        } else {
            updatedCategory.image_url = prevData[0].image_url;
            updatedCategory.image_public_id = prevData[0].image_public_id;
        }
        const result = await db.update(secondaryCategoriesTable).set(updatedCategory).where(eq(secondaryCategoriesTable.id, id)).returning();
        return res.status(200).json({ success: true, data: { id: result[0].id, name: result[0].name, image_url: result[0].image_url, primary_id: result[0].primary_id } });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
}

export const deleteSecondaryCategory = async (req, res) => {
    const { id } = req.params;
    try {
        const prevEntry = await db.select().from(secondaryCategoriesTable).where(eq(secondaryCategoriesTable.id, id));
        await cloudinary.uploader.destroy(prevEntry[0].image_public_id);
        await db.delete(secondaryCategoriesTable).where(eq(secondaryCategoriesTable.id, id));
        return res.sendStatus(204);
    } catch (error) {
        if (error.cause.detail.includes("terciary_categories")) {
            return res.status(409).json({ success: false, message: "Cannot delete category with associated subcategories" });
        } else if (error.cause.detail.includes("models")) {
            return res.status(409).json({ success: false, message: "Cannot delete category with associated products" });
        }
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
}

export const createTerciaryCategory = async (req, res) => {
    const { name, image, parent_id } = req.body;
    if (!name || !image || !parent_id) {
        return res.status(400).json({ success: false, message: "Missing required fields" });
    }
    const newCategory = { name, image_url: "", image_public_id: "", secondary_id: parent_id };
    try {
        if (image !== "") {
            const url = await cloudinary.uploader.upload(image, UPLOADER_OPTIONS);
            newCategory.image_url = url.secure_url;
            newCategory.image_public_id = url.public_id;
        }
        const result = await db.insert(terciaryCategoriesTable).values(newCategory).returning();
        return res.status(201).json({ success: true, data: { id: result[0].id, name: result[0].name, image_url: result[0].image_url, secondary_id: result[0].secondary_id } });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
}

export const updateTerciaryCategory = async (req, res) => {
    const { id } = req.params;
    const { name, image, secondary_id } = req.body;
    if (!name || !image) {
        return res.status(400).json({ success: false, message: "Missing required fields" });
    }
    const updatedCategory = { name, image_url: "", image_public_id: "", secondary_id };
    try {
        //Get previous data
        const prevData = await db.select().from(terciaryCategoriesTable).where(eq(terciaryCategoriesTable.id, id));
        //Check if there is a new image sent, if so, delete the previous one
        if (image !== prevData[0].image_url) {
            await cloudinary.uploader.destroy(prevData[0].image_url);
            //Upload new image if any
            if (image === "") {
                updatedCategory.image_url = "";
                updatedCategory.image_public_id = "";
            } else {
                const url = await cloudinary.uploader.upload(image, UPLOADER_OPTIONS);
                updatedCategory.image_url = url.secure_url;
                updatedCategory.image_public_id = url.public_id;
            }
        } else {
            updatedCategory.image_url = prevData[0].image_url;
            updatedCategory.image_public_id = prevData[0].image_public_id;
        }
        const result = await db.update(terciaryCategoriesTable).set(updatedCategory).where(eq(terciaryCategoriesTable.id, id)).returning();
        return res.status(200).json({ success: true, data: { id: result[0].id, name: result[0].name, image_url: result[0].image_url, secondary_id: result[0].secondary_id } });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
}

export const deleteTerciaryCategory = async (req, res) => {
    const { id } = req.params;
    try {
        const prevEntry = await db.select().from(terciaryCategoriesTable).where(eq(terciaryCategoriesTable.id, id));
        await cloudinary.uploader.destroy(prevEntry[0].image_public_id);
        await db.delete(terciaryCategoriesTable).where(eq(terciaryCategoriesTable.id, id));
        return res.sendStatus(204);
    } catch (error) {
        if (error.cause.detail.includes("models")) {
            return res.status(409).json({ success: false, message: "Cannot delete category with associated products" });
        }
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
}