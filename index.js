const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const dotenv = require("dotenv");
const nodemailer = require("nodemailer");
require("dotenv").config();
const port = process.env.PORT || 5000;
const app = express();
const fs = require("fs");
const path = require("path");
const cron = require("node-cron");
const { v4: uuidv4 } = require("uuid");

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send({
    success: false,
    message: "Internal Server Error",
    error: err.stack,
  });
});

app.use(cors());
app.use(express.json());

// Create a transporter variable to store the nodemailer transporter
let transporter;

// Function to initialize or reinitialize SMTP transporter
function initializeTransporter() {
  transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  // Verify the transporter works
  transporter.verify((error) => {
    if (error) {
      console.error("SMTP Transporter verification failed:", error);
    } else {
      console.log("SMTP Transporter is ready to send emails");
    }
  });

  return transporter;
}

// Initialize SMTP transporter on server start
initializeTransporter();

// MongoDB connection URI
const uri =
  "mongodb+srv://EcomDescriptionGeneratorOne:KZT24p40T1ZcR9AV@cluster0.ohwnxyq.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";
const client = new MongoClient(uri, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverApi: ServerApiVersion.v1,
});

async function run() {
  try {
    await client.connect();
    /* new collection start */

    const bannerSectionCollection = client
      .db("marketPlaceDB")
      .collection("bannerSection");
    const allFeaturesCollection = client
      .db("marketPlaceDB")
      .collection("allFeatures");
    const aboutSectionCollection = client
      .db("marketPlaceDB")
      .collection("allAboutSection");
    const TestimonialsSectionCollection = client
      .db("marketPlaceDB")
      .collection("TestimonialsSection");
    const footerSectionCollection = client
      .db("marketPlaceDB")
      .collection("footerSection");
    const geminiKeysCollection = client
      .db("marketPlaceDB")
      .collection("geminiKeys");
    /* new collection end */
    const usersCollection = client.db("marketPlaceDB").collection("users");

    const packageCollections = client
      .db("marketPlaceDB")
      .collection("packages");
    const orderCollections = client.db("marketPlaceDB").collection("orders");
    const supportMessageCollections = client
      .db("marketPlaceDB")
      .collection("supportMessage");
    const solutionsSectionCollections = client
      .db("marketPlaceDB")
      .collection("solutionsSection");
    const CollaborationSectionCollection = client
      .db("marketPlaceDB")
      .collection("CollaborationSection");
    const TestimonialsSectionHeaderCollection = client
      .db("marketPlaceDB")
      .collection("TestimonialsSectionHeader");

    const contactPageCollection = client
      .db("marketPlaceDB")
      .collection("contactPage");
    const paypalCollection = client.db("marketPlaceDB").collection("paypal");
    const itemsOrderCollection = client
      .db("marketPlaceDB")
      .collection("itemsOrder");

    /* itemsOrderCollection */
    app.post("/new-item-order", async (req, res) => {
      const order = {
        ...req.body,
        createdAt: new Date(),
      };

      try {
        const result = await itemsOrderCollection.insertOne(order);

        // Send response first — don't block user
        res.send(result);

        // Background email sending
        sendOrderEmail(order).catch((error) => {
          console.error("Email sending failed:", error);
        });
      } catch (error) {
        console.error("Order creation failed:", error);
        res.status(500).json({ message: "Order creation failed." });
      }
    });

    // Email sending function
    async function sendOrderEmail(order) {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const mailOptions = {
        from: process.env.MY_EMAIL,
        to: order.customerEmail,
        subject: `🎉 Order Confirmed - ${order.packageName}`,
        html: `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body {
          font-family: 'Segoe UI', sans-serif;
          background-color: #f4f4f4;
          margin: 0;
          padding: 0;
        }
        .container {
          background-color: #ffffff;
          margin: 40px auto;
          padding: 30px;
          max-width: 600px;
          border-radius: 8px;
          box-shadow: 0 0 10px rgba(0,0,0,0.05);
        }
        .header {
          text-align: center;
          padding-bottom: 20px;
          border-bottom: 1px solid #ddd;
        }
        .header h2 {
          color: #333;
        }
        .content {
          padding: 20px 0;
          color: #555;
        }
        .content p {
          margin: 10px 0;
        }
        .details {
          background-color: #f9f9f9;
          padding: 15px;
          border-radius: 5px;
          margin: 20px 0;
        }
        .details strong {
          display: inline-block;
          width: 140px;
        }
        .button {
          display: inline-block;
          padding: 12px 20px;
          margin-top: 20px;
          background-color: #007BFF;
          color: #fff;
          text-decoration: none;
          border-radius: 5px;
        }
        .footer {
          text-align: center;
          margin-top: 30px;
          font-size: 12px;
          color: #999;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h2>Order Confirmation</h2>
          <p>Thank you for your order, ${order.customerName}!</p>
        </div>
        <div class="content">
          <p>Your order has been successfully placed. Here are your order details:</p>
          <div class="details">
            <p><strong>Order ID:</strong> ${order.orderId}</p>
            <p><strong>Item Name:</strong> ${order.packageName}</p>
            <p><strong>Price:</strong> $${order.packagePrice}</p>
            <p><strong>Processing Fee:</strong> $${order.processingFee}</p>
            <p><strong>Total Price:</strong> $${order.totalPrice}</p>
            <p><strong>Order Date:</strong> ${order.orderDate}</p>
          <p><strong>Status:</strong> ${
            order.paymentStatus.charAt(0).toUpperCase() +
            order.paymentStatus.slice(1).toLowerCase()
          }</p>

          </div>
          <p>We will process your order shortly. You can track your order status in your account.</p>
        </div>
        <div class="footer">
          <p>If you have any questions, feel free to reply to this email.</p>
          <p>© ${new Date().getFullYear()}. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `,
      };
      await transporter.sendMail(mailOptions);
    }

    // GET all Gemini API keys
    app.get("/api/gemini-keys", async (req, res) => {
      try {
        const keys = await geminiKeysCollection
          .find({})
          .sort({ createdAt: -1 })
          .toArray();

        res.status(200).send({
          success: true,
          data: keys,
          message: "Gemini API keys fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching Gemini API keys:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch Gemini API keys",
          error: error.message,
        });
      }
    });

    // POST - Add a new Gemini API key
    app.post("/api/gemini-keys", async (req, res) => {
      try {
        const { name, key, isActive } = req.body;

        // Validate required fields
        if (!name || !key) {
          return res.status(400).send({
            success: false,
            message: "Name and key are required fields",
          });
        }

        const newKey = {
          name: name.trim(),
          key: key.trim(),
          isActive: typeof isActive === "boolean" ? isActive : true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        const result = await geminiKeysCollection.insertOne(newKey);

        res.status(201).send({
          success: true,
          data: { ...newKey, _id: result.insertedId },
          message: "Gemini API key added successfully",
        });
      } catch (error) {
        console.error("Error adding Gemini API key:", error);
        res.status(500).send({
          success: false,
          message: "Failed to add Gemini API key",
          error: error.message,
        });
      }
    });

    // PUT - Update a Gemini API key
    app.put("/api/gemini-keys/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const { name, key, isActive } = req.body;

        // Validate required fields
        if (!name || !key) {
          return res.status(400).send({
            success: false,
            message: "Name and key are required fields",
          });
        }

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid key ID",
          });
        }

        const updateData = {
          name: name.trim(),
          key: key.trim(),
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        const result = await geminiKeysCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: updateData }
        );

        if (result.matchedCount === 0) {
          return res.status(404).send({
            success: false,
            message: "Gemini API key not found",
          });
        }

        // Get the updated key
        const updatedKey = await geminiKeysCollection.findOne({
          _id: new ObjectId(id),
        });

        res.status(200).send({
          success: true,
          data: updatedKey,
          message: "Gemini API key updated successfully",
        });
      } catch (error) {
        console.error("Error updating Gemini API key:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update Gemini API key",
          error: error.message,
        });
      }
    });

    // DELETE - Remove a Gemini API key
    app.delete("/api/gemini-keys/:id", async (req, res) => {
      try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid key ID",
          });
        }

        const result = await geminiKeysCollection.deleteOne({
          _id: new ObjectId(id),
        });

        if (result.deletedCount === 0) {
          return res.status(404).send({
            success: false,
            message: "Gemini API key not found",
          });
        }

        res.status(200).send({
          success: true,
          message: "Gemini API key deleted successfully",
        });
      } catch (error) {
        console.error("Error deleting Gemini API key:", error);
        res.status(500).send({
          success: false,
          message: "Failed to delete Gemini API key",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle active status of a Gemini API key
    app.patch("/api/gemini-keys/:id/toggle", async (req, res) => {
      try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid key ID",
          });
        }

        // Find the current key to get its current status
        const currentKey = await geminiKeysCollection.findOne({
          _id: new ObjectId(id),
        });

        if (!currentKey) {
          return res.status(404).send({
            success: false,
            message: "Gemini API key not found",
          });
        }

        const newActiveStatus = !currentKey.isActive;

        const result = await geminiKeysCollection.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        // Get the updated key
        const updatedKey = await geminiKeysCollection.findOne({
          _id: new ObjectId(id),
        });

        res.status(200).send({
          success: true,
          data: updatedKey,
          message: `Gemini API key ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
        });
      } catch (error) {
        console.error("Error toggling Gemini API key status:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle Gemini API key status",
          error: error.message,
        });
      }
    });

    // ===============================
    // bannerSectionCollection (banner)
    // ===============================

    const defaultBannerData = {
      subTitle: "Best AI Image Generator",
      mainTitle: "What if AI could make any piece of",
      highlightText: "Art or Image",
      description:
        "AIMug is an artificial art generator that turns your ideas into one-of-a-kind artwork and photographs in seconds.\n\nExperience the power of artificial intelligence in creating stunning visuals that match your imagination.",
      buttonText: "Start Creating",
      buttonLink: "/create",
      youtubeUrl: "",
      backgroundImage: "",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET banner section data
    app.get("/api/banner-section", async (req, res) => {
      try {
        let bannerSection = await bannerSectionCollection.findOne({});

        // If no data exists, create default data
        if (!bannerSection) {
          await bannerSectionCollection.insertOne(defaultBannerData);
          bannerSection = defaultBannerData;
        }

        res.status(200).send({
          success: true,
          data: bannerSection,
          message: "Banner section data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching banner section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch banner section data",
          error: error.message,
        });
      }
    });

    // CREATE/UPDATE banner section data
    app.put("/api/banner-section", async (req, res) => {
      try {
        const {
          subTitle,
          mainTitle,
          highlightText,
          description,
          buttonText,
          buttonLink,
          youtubeUrl,
          backgroundImage,
          isActive,
        } = req.body;

        // Validate required fields
        if (!mainTitle) {
          return res.status(400).send({
            success: false,
            message: "Main title is required",
          });
        }

        // Validate YouTube URL if provided
        if (youtubeUrl) {
          const youtubeRegex =
            /^(https?:\/\/)?(www\.)?(youtube\.com\/(watch\?v=|embed\/)|youtu\.be\/).+/;
          if (!youtubeRegex.test(youtubeUrl)) {
            return res.status(400).send({
              success: false,
              message: "Invalid YouTube URL format",
            });
          }
        }

        // Validate background image URL if provided
        if (backgroundImage) {
          const urlRegex = /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp)$/i;
          if (!urlRegex.test(backgroundImage)) {
            return res.status(400).send({
              success: false,
              message: "Invalid background image URL format",
            });
          }
        }

        const bannerSectionData = {
          subTitle: subTitle || "",
          mainTitle: mainTitle.trim(),
          highlightText: highlightText || "",
          description: description || "",
          buttonText: buttonText || "Start Creating",
          buttonLink: buttonLink || "/create",
          youtubeUrl: youtubeUrl || "",
          backgroundImage: backgroundImage || "",
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        // Check if a document already exists
        const existingSection = await bannerSectionCollection.findOne({});

        if (existingSection) {
          // Update existing document
          await bannerSectionCollection.updateOne(
            {},
            { $set: bannerSectionData }
          );
        } else {
          // Create new document if one doesn't exist
          bannerSectionData.createdAt = new Date();
          await bannerSectionCollection.insertOne(bannerSectionData);
        }

        // Fetch and return updated data
        const updatedSection = await bannerSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Banner section updated successfully",
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error updating banner section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update banner section data",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle banner active status
    app.patch("/api/banner-section/toggle", async (req, res) => {
      try {
        const existingSection = await bannerSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Banner section not found",
          });
        }

        const newActiveStatus = !existingSection.isActive;

        await bannerSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedSection = await bannerSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: `Banner section ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error toggling banner section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle banner section status",
          error: error.message,
        });
      }
    });

    // DELETE banner section (soft delete by setting isActive to false)
    app.delete("/api/banner-section", async (req, res) => {
      try {
        const existingSection = await bannerSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Banner section not found",
          });
        }

        await bannerSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: false,
              updatedAt: new Date(),
            },
          }
        );

        res.status(200).send({
          success: true,
          message: "Banner section deactivated successfully",
        });
      } catch (error) {
        console.error("Error deactivating banner section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to deactivate banner section",
          error: error.message,
        });
      }
    });

    // POST - Reset banner section to default
    app.post("/api/banner-section/reset", async (req, res) => {
      try {
        // Delete existing document
        await bannerSectionCollection.deleteMany({});

        // Insert fresh default data
        const resetData = { ...defaultBannerData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();

        await bannerSectionCollection.insertOne(resetData);

        const newSection = await bannerSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Banner section reset to default successfully",
          data: newSection,
        });
      } catch (error) {
        console.error("Error resetting banner section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset banner section",
          error: error.message,
        });
      }
    });

    // GET banner section statistics (for admin dashboard)
    app.get("/api/banner-section/stats", async (req, res) => {
      try {
        const bannerSection = await bannerSectionCollection.findOne({});

        if (!bannerSection) {
          return res.status(404).send({
            success: false,
            message: "Banner section not found",
          });
        }

        const stats = {
          isActive: bannerSection.isActive,
          hasYoutubeVideo: !!bannerSection.youtubeUrl,
          hasBackgroundImage: !!bannerSection.backgroundImage,
          lastUpdated: bannerSection.updatedAt,
          createdAt: bannerSection.createdAt,
          contentLength: {
            title: bannerSection.mainTitle?.length || 0,
            description: bannerSection.description?.length || 0,
          },
        };

        res.status(200).send({
          success: true,
          data: stats,
          message: "Banner section statistics fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching banner section stats:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch banner section statistics",
          error: error.message,
        });
      }
    });

    // ===============================
    // Features Section Collection
    // ===============================

    // GET features section data
    app.get("/api/features-section", async (req, res) => {
      try {
        const features = await allFeaturesCollection
          .find({})
          .sort({ order: 1 })
          .toArray();

        res.status(200).send({
          success: true,
          data: features,
          message: "Features section data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching features section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch features section data",
          error: error.message,
        });
      }
    });

    // POST - Create a new feature
    app.post("/api/features-section", async (req, res) => {
      try {
        const { title, description, icon, category, order } = req.body;

        // Validate required fields
        if (!title || !description) {
          return res.status(400).send({
            success: false,
            message: "Title and description are required",
          });
        }

        const newFeature = {
          title: title.trim(),
          description: description.trim(),
          icon: icon || "fi fi-tr-memo-circle-check",
          category: category || "AI Features",
          order: order || 0,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        const result = await allFeaturesCollection.insertOne(newFeature);

        res.status(201).send({
          success: true,
          data: { ...newFeature, _id: result.insertedId },
          message: "Feature created successfully",
        });
      } catch (error) {
        console.error("Error creating feature:", error);
        res.status(500).send({
          success: false,
          message: "Failed to create feature",
          error: error.message,
        });
      }
    });

    // PUT - Update a feature
    app.put("/api/features-section/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const { title, description, icon, category, order } = req.body;

        // Validate required fields
        if (!title || !description) {
          return res.status(400).send({
            success: false,
            message: "Title and description are required",
          });
        }

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid feature ID",
          });
        }

        const updatedFeature = {
          title: title.trim(),
          description: description.trim(),
          icon: icon || "fi fi-tr-memo-circle-check",
          category: category || "AI Features",
          order: order || 0,
          updatedAt: new Date(),
        };

        const result = await allFeaturesCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: updatedFeature }
        );

        if (result.matchedCount === 0) {
          return res.status(404).send({
            success: false,
            message: "Feature not found",
          });
        }

        // Get the updated feature
        const feature = await allFeaturesCollection.findOne({
          _id: new ObjectId(id),
        });

        res.status(200).send({
          success: true,
          data: feature,
          message: "Feature updated successfully",
        });
      } catch (error) {
        console.error("Error updating feature:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update feature",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle feature active status
    app.patch("/api/features-section/:id/toggle", async (req, res) => {
      try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid feature ID",
          });
        }

        const feature = await allFeaturesCollection.findOne({
          _id: new ObjectId(id),
        });

        if (!feature) {
          return res.status(404).send({
            success: false,
            message: "Feature not found",
          });
        }

        const newActiveStatus = !feature.isActive;

        await allFeaturesCollection.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedFeature = await allFeaturesCollection.findOne({
          _id: new ObjectId(id),
        });

        res.status(200).send({
          success: true,
          data: updatedFeature,
          message: `Feature ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
        });
      } catch (error) {
        console.error("Error toggling feature status:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle feature status",
          error: error.message,
        });
      }
    });

    // DELETE - Delete a feature
    app.delete("/api/features-section/:id", async (req, res) => {
      try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid feature ID",
          });
        }

        const result = await allFeaturesCollection.deleteOne({
          _id: new ObjectId(id),
        });

        if (result.deletedCount === 0) {
          return res.status(404).send({
            success: false,
            message: "Feature not found",
          });
        }

        res.status(200).send({
          success: true,
          message: "Feature deleted successfully",
        });
      } catch (error) {
        console.error("Error deleting feature:", error);
        res.status(500).send({
          success: false,
          message: "Failed to delete feature",
          error: error.message,
        });
      }
    });

    // POST - Reset features to default
    app.post("/api/features-section/reset", async (req, res) => {
      try {
        // Delete all existing features
        await allFeaturesCollection.deleteMany({});

        // Default features data
        const defaultFeatures = [
          {
            title: "Unique Content",
            description:
              "Our AI text generator will give you the best solution.",
            icon: "fi fi-tr-memo-circle-check",
            category: "AI Features",
            order: 0,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          {
            title: "Quick Result",
            description:
              "Our AI text generator will give you the best solution.",
            icon: "fi fi-tr-hourglass-start",
            category: "AI Features",
            order: 1,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          {
            title: "User Friendly",
            description:
              "Our AI text generator will give you the best solution.",
            icon: "fi fi-tr-puzzle-alt",
            category: "AI Features",
            order: 2,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          {
            title: "Unlimited Result",
            description:
              "Our AI text generator will give you the best solution.",
            icon: "fi fi-tr-copy-image",
            category: "AI Features",
            order: 3,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ];

        // Insert default features
        await allFeaturesCollection.insertMany(defaultFeatures);

        res.status(200).send({
          success: true,
          data: defaultFeatures,
          message: "Features reset to default successfully",
        });
      } catch (error) {
        console.error("Error resetting features:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset features",
          error: error.message,
        });
      }
    });

    // ===============================
    // About Section Collection
    // ===============================

    // Default about section data
    const defaultAboutData = {
      section1: {
        subtitle: "What We Do",
        title: "Create your own AI business easily.",
        description:
          "AI systems can analyze data, recognize patterns, make decisions, and even adapt and improve over time. Whether it's speech recognition, image processing, or problem solving.",
        features: [
          { text: "Natural Language Processing" },
          { text: "AI refers to the simulation of human" },
          { text: "Generating art, music, and literature." },
        ],
        buttonText: "About Us",
        buttonLink: "about.html",
        images: [
          {
            url: "https://bestwpware.com/html/tf/aithm-demo/assets/img/all-img/about-3.png",
            alt: "About image 1",
          },
          {
            url: "https://bestwpware.com/html/tf/aithm-demo/assets/img/all-img/about-3.png",
            alt: "About image 2",
          },
        ],
        isActive: true,
      },
      section2: {
        subtitle: "What We Do",
        title: "Create your own AI business easily.",
        description:
          "AI systems can analyze data, recognize patterns, make decisions, and even adapt and improve over time. Whether it's speech recognition, image processing, or problem solving.",
        features: [
          { text: "Natural Language Processing" },
          { text: "AI refers to the simulation of human" },
          { text: "Generating art, music, and literature." },
        ],
        buttonText: "About Us",
        buttonLink: "about.html",
        images: [
          {
            url: "https://bestwpware.com/html/tf/aithm-demo/assets/img/all-img/about-3.png",
            alt: "About image 3",
          },
          {
            url: "https://bestwpware.com/html/tf/aithm-demo/assets/img/all-img/about-4.png",
            alt: "About image 4",
          },
        ],
        isActive: true,
      },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET about section data
    app.get("/api/about-section", async (req, res) => {
      try {
        let aboutSection = await aboutSectionCollection.findOne({});

        // If no data exists, create default data
        if (!aboutSection) {
          await aboutSectionCollection.insertOne(defaultAboutData);
          aboutSection = defaultAboutData;
        }

        res.status(200).send({
          success: true,
          data: aboutSection,
          message: "About section data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching about section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch about section data",
          error: error.message,
        });
      }
    });

    // PUT - Update about section data
    app.put("/api/about-section", async (req, res) => {
      try {
        const { section1, section2, isActive } = req.body;

        // Validate required fields
        if (!section1 || !section2) {
          return res.status(400).send({
            success: false,
            message: "Both sections are required",
          });
        }

        if (!section1.title || !section2.title) {
          return res.status(400).send({
            success: false,
            message: "Section titles are required",
          });
        }

        // Validate image URLs if provided
        const validateImages = (images) => {
          if (!images) return true;

          for (const image of images) {
            if (image.url) {
              const urlRegex = /^https?:\/\/.+\.(jpg|jpeg|png|gif|webp)$/i;
              if (!urlRegex.test(image.url)) {
                return false;
              }
            }
          }
          return true;
        };

        if (
          !validateImages(section1.images) ||
          !validateImages(section2.images)
        ) {
          return res.status(400).send({
            success: false,
            message: "Invalid image URL format",
          });
        }

        const aboutSectionData = {
          section1: {
            subtitle: section1.subtitle || "",
            title: section1.title.trim(),
            description: section1.description || "",
            features: section1.features || [],
            buttonText: section1.buttonText || "",
            buttonLink: section1.buttonLink || "#",
            images: section1.images || [],
            isActive:
              typeof section1.isActive === "boolean" ? section1.isActive : true,
          },
          section2: {
            subtitle: section2.subtitle || "",
            title: section2.title.trim(),
            description: section2.description || "",
            features: section2.features || [],
            buttonText: section2.buttonText || "",
            buttonLink: section2.buttonLink || "#",
            images: section2.images || [],
            isActive:
              typeof section2.isActive === "boolean" ? section2.isActive : true,
          },
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        // Check if a document already exists
        const existingSection = await aboutSectionCollection.findOne({});

        if (existingSection) {
          // Update existing document
          await aboutSectionCollection.updateOne(
            {},
            { $set: aboutSectionData }
          );
        } else {
          // Create new document if one doesn't exist
          aboutSectionData.createdAt = new Date();
          await aboutSectionCollection.insertOne(aboutSectionData);
        }

        // Fetch and return updated data
        const updatedSection = await aboutSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "About section updated successfully",
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error updating about section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update about section data",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle about section active status
    app.patch("/api/about-section/toggle", async (req, res) => {
      try {
        const existingSection = await aboutSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "About section not found",
          });
        }

        const newActiveStatus = !existingSection.isActive;

        await aboutSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedSection = await aboutSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: `About section ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error toggling about section status:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle about section status",
          error: error.message,
        });
      }
    });

    // DELETE - About section (soft delete by setting isActive to false)
    app.delete("/api/about-section", async (req, res) => {
      try {
        const existingSection = await aboutSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "About section not found",
          });
        }

        await aboutSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: false,
              updatedAt: new Date(),
            },
          }
        );

        res.status(200).send({
          success: true,
          message: "About section deactivated successfully",
        });
      } catch (error) {
        console.error("Error deactivating about section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to deactivate about section",
          error: error.message,
        });
      }
    });

    // POST - Reset about section to default
    app.post("/api/about-section/reset", async (req, res) => {
      try {
        // Delete existing document
        await aboutSectionCollection.deleteMany({});

        // Insert fresh default data
        const resetData = { ...defaultAboutData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();

        await aboutSectionCollection.insertOne(resetData);

        const newSection = await aboutSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "About section reset to default successfully",
          data: newSection,
        });
      } catch (error) {
        console.error("Error resetting about section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset about section",
          error: error.message,
        });
      }
    });

    // ===============================
    // solutionsSectionCollections
    // ===============================

    // Add this inside your run() function after the existing collections

    // Solutions Section API
    const defaultSolutionsData = {
      sections: [
        {
          id: "section1",
          title:
            "A magical tool to create awesome <span>art &amp; image</span>",
          description:
            "A Magical Tool to Optimize you content for the first know who you're targeting. Identify your target audience understand their needs, interests, and pain points.",
          imageUrl: "images/resource/art-and-image-tool-img-1.png",
          imageAlt: "Art and image tool",
          layout: "image-left",
        },
        {
          id: "section2",
          title: "Enhance your workflow with <span>smart tools</span>",
          description:
            "Streamline your content creation process with intelligent tools designed to save time, boost creativity, and improve efficiency.",
          imageUrl: "images/resource/art-and-image-tool-img-1.png",
          imageAlt: "Smart tools illustration",
          layout: "image-right",
        },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET solutions section data
    app.get("/api/solutions-section", async (req, res) => {
      try {
        let solutionsSection = await solutionsSectionCollections.findOne({});

        // If no data exists, create default data
        if (!solutionsSection) {
          await solutionsSectionCollections.insertOne(defaultSolutionsData);
          solutionsSection = defaultSolutionsData;
        }

        res.status(200).send({
          success: true,
          data: solutionsSection,
          message: "Solutions section data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching solutions section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch solutions section data",
          error: error.message,
        });
      }
    });

    // UPDATE solutions section data
    app.put("/api/solutions-section", async (req, res) => {
      try {
        const { sections } = req.body;

        // Validate sections data
        if (!Array.isArray(sections) || sections.length === 0) {
          return res.status(400).send({
            success: false,
            message: "Sections must be a non-empty array",
          });
        }

        // Validate each section
        for (const section of sections) {
          if (
            !section.title ||
            !section.description ||
            !section.imageUrl ||
            !section.layout
          ) {
            return res.status(400).send({
              success: false,
              message:
                "Each section must have title, description, imageUrl, and layout",
            });
          }

          if (
            section.layout !== "image-left" &&
            section.layout !== "image-right"
          ) {
            return res.status(400).send({
              success: false,
              message: "Layout must be either 'image-left' or 'image-right'",
            });
          }
        }

        const updateData = {
          sections: sections,
          updatedAt: new Date(),
        };

        // Update existing document or create new one
        const result = await solutionsSectionCollections.findOneAndUpdate(
          {},
          { $set: updateData },
          { upsert: true, returnDocument: "after" }
        );

        res.status(200).send({
          success: true,
          message: "Solutions section updated successfully",
          data: result.value,
        });
      } catch (error) {
        console.error("Error updating solutions section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update solutions section data",
          error: error.message,
        });
      }
    });

    // Optional: Add endpoint to add a new section
    app.post("/api/solutions-section/section", async (req, res) => {
      try {
        const { title, description, imageUrl, imageAlt, layout } = req.body;

        if (!title || !description || !imageUrl || !layout) {
          return res.status(400).send({
            success: false,
            message: "Title, description, imageUrl, and layout are required",
          });
        }

        if (layout !== "image-left" && layout !== "image-right") {
          return res.status(400).send({
            success: false,
            message: "Layout must be either 'image-left' or 'image-right'",
          });
        }

        const newSection = {
          id: new ObjectId().toString(),
          title,
          description,
          imageUrl,
          imageAlt: imageAlt || "",
          layout,
        };

        const result = await solutionsSectionCollections.findOneAndUpdate(
          {},
          {
            $push: { sections: newSection },
            $set: { updatedAt: new Date() },
          },
          { upsert: true, returnDocument: "after" }
        );

        res.status(201).send({
          success: true,
          message: "Section added successfully",
          data: result.value,
        });
      } catch (error) {
        console.error("Error adding section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to add section",
          error: error.message,
        });
      }
    });

    // Optional: Add endpoint to update a specific section
    app.patch("/api/solutions-section/section/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const updates = req.body;

        // Find the document
        const document = await solutionsSectionCollections.findOne({});
        if (!document) {
          return res.status(404).send({
            success: false,
            message: "Solutions section not found",
          });
        }

        // Find the section index
        const sectionIndex = document.sections.findIndex((s) => s.id === id);
        if (sectionIndex === -1) {
          return res.status(404).send({
            success: false,
            message: "Section not found",
          });
        }

        // Validate layout if provided
        if (
          updates.layout &&
          updates.layout !== "image-left" &&
          updates.layout !== "image-right"
        ) {
          return res.status(400).send({
            success: false,
            message: "Layout must be either 'image-left' or 'image-right'",
          });
        }

        // Update the section
        const updatedSections = [...document.sections];
        updatedSections[sectionIndex] = {
          ...updatedSections[sectionIndex],
          ...updates,
        };

        // Update the document
        const result = await solutionsSectionCollections.findOneAndUpdate(
          {},
          {
            $set: {
              sections: updatedSections,
              updatedAt: new Date(),
            },
          },
          { returnDocument: "after" }
        );

        res.status(200).send({
          success: true,
          message: "Section updated successfully",
          data: result.value,
        });
      } catch (error) {
        console.error("Error updating section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update section",
          error: error.message,
        });
      }
    });

    // Optional: Add endpoint to delete a section
    app.delete("/api/solutions-section/section/:id", async (req, res) => {
      try {
        const { id } = req.params;

        // Find the document
        const document = await solutionsSectionCollections.findOne({});
        if (!document) {
          return res.status(404).send({
            success: false,
            message: "Solutions section not found",
          });
        }

        // Remove the section
        const updatedSections = document.sections.filter((s) => s.id !== id);

        // Update the document
        const result = await solutionsSectionCollections.findOneAndUpdate(
          {},
          {
            $set: {
              sections: updatedSections,
              updatedAt: new Date(),
            },
          },
          { returnDocument: "after" }
        );

        res.status(200).send({
          success: true,
          message: "Section deleted successfully",
          data: result.value,
        });
      } catch (error) {
        console.error("Error deleting section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to delete section",
          error: error.message,
        });
      }
    });

    // ===============================
    // CollaborationSectionCollection
    // ===============================

    // Default collaboration data
    const defaultCollaborationData = {
      title: "Featured art and Creations from <span>GenArt</span> Community",
      items: [
        {
          id: uuidv4(),
          imageUrl:
            "https://marveltheme.com/tf/html/aimug/images/case/case-two-1-1.jpg",
          user: {
            name: "Genart_24",
            imageUrl:
              "https://marveltheme.com/tf/html/aimug/images/case/case-two-user-img.png",
          },
          postTime: "23 hr. ago",
          description:
            "realistic photograph of a artistic rock cityscape where towering...",
          prompt:
            "realistic photograph of a artistic rock cityscape where towering",
        },
        {
          id: uuidv4(),
          imageUrl:
            "https://marveltheme.com/tf/html/aimug/images/case/case-two-1-2.jpg",
          user: {
            name: "Genart_24",
            imageUrl:
              "https://marveltheme.com/tf/html/aimug/images/case/case-two-user-img.png",
          },
          postTime: "2 days ago",
          description:
            "abstract digital painting of a futuristic cityscape at sunset",
          prompt:
            "abstract digital painting of a futuristic cityscape at sunset",
        },
      ],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET collaboration section data
    app.get("/api/collaboration-section", async (req, res) => {
      try {
        let collaborationSection = await CollaborationSectionCollection.findOne(
          {}
        );

        // If no data exists, create default data
        if (!collaborationSection) {
          await CollaborationSectionCollection.insertOne(
            defaultCollaborationData
          );
          collaborationSection = defaultCollaborationData;
        }

        res.status(200).send({
          success: true,
          data: collaborationSection,
          message: "Collaboration section data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching collaboration section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch collaboration section data",
          error: error.message,
        });
      }
    });

    // CREATE/UPDATE collaboration section data
    app.put("/api/collaboration-section", async (req, res) => {
      try {
        const { title, items, isActive } = req.body;

        // Validate required fields
        if (!title) {
          return res.status(400).send({
            success: false,
            message: "Title is required",
          });
        }

        const collaborationSectionData = {
          title: title.trim(),
          items: items || [],
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        // Check if a document already exists
        const existingSection = await CollaborationSectionCollection.findOne(
          {}
        );

        if (existingSection) {
          // Update existing document
          await CollaborationSectionCollection.updateOne(
            {},
            { $set: collaborationSectionData }
          );
        } else {
          // Create new document if one doesn't exist
          collaborationSectionData.createdAt = new Date();
          await CollaborationSectionCollection.insertOne(
            collaborationSectionData
          );
        }

        // Fetch and return updated data
        const updatedSection = await CollaborationSectionCollection.findOne({});
        res.status(200).send({
          success: true,
          message: "Collaboration section updated successfully",
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error updating collaboration section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update collaboration section data",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle collaboration section active status
    app.patch("/api/collaboration-section/toggle", async (req, res) => {
      try {
        const existingSection = await CollaborationSectionCollection.findOne(
          {}
        );

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Collaboration section not found",
          });
        }

        const newActiveStatus = !existingSection.isActive;

        await CollaborationSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedSection = await CollaborationSectionCollection.findOne({});
        res.status(200).send({
          success: true,
          message: `Collaboration section ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error toggling collaboration section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle collaboration section status",
          error: error.message,
        });
      }
    });

    // POST - Add a new collaboration item
    app.post("/api/collaboration-section/items", async (req, res) => {
      try {
        const { imageUrl, user, postTime, description, prompt } = req.body;

        // Validate required fields
        if (!imageUrl || !description) {
          return res.status(400).send({
            success: false,
            message: "Image URL and description are required",
          });
        }

        const newItem = {
          id: uuidv4(),
          imageUrl,
          user: user || { name: "Anonymous", imageUrl: "" },
          postTime: postTime || "Just now",
          description,
          prompt: prompt || description,
        };

        const result = await CollaborationSectionCollection.updateOne(
          {},
          {
            $push: { items: newItem },
            $set: { updatedAt: new Date() },
          },
          { upsert: true }
        );

        if (result.matchedCount === 0 && result.upsertedCount === 0) {
          return res.status(404).send({
            success: false,
            message: "Failed to add collaboration item",
          });
        }

        const updatedSection = await CollaborationSectionCollection.findOne({});
        res.status(201).send({
          success: true,
          message: "Collaboration item added successfully",
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error adding collaboration item:", error);
        res.status(500).send({
          success: false,
          message: "Failed to add collaboration item",
          error: error.message,
        });
      }
    });

    // PUT - Update a collaboration item
    app.put("/api/collaboration-section/items/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const { imageUrl, user, postTime, description, prompt } = req.body;

        const updateData = {};
        if (imageUrl !== undefined) updateData["items.$.imageUrl"] = imageUrl;
        if (user !== undefined) updateData["items.$.user"] = user;
        if (postTime !== undefined) updateData["items.$.postTime"] = postTime;
        if (description !== undefined)
          updateData["items.$.description"] = description;
        if (prompt !== undefined) updateData["items.$.prompt"] = prompt;

        updateData.updatedAt = new Date();

        const result = await CollaborationSectionCollection.updateOne(
          { "items.id": id },
          { $set: updateData }
        );

        if (result.matchedCount === 0) {
          return res.status(404).send({
            success: false,
            message: "Collaboration item not found",
          });
        }

        const updatedSection = await CollaborationSectionCollection.findOne({});
        res.status(200).send({
          success: true,
          message: "Collaboration item updated successfully",
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error updating collaboration item:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update collaboration item",
          error: error.message,
        });
      }
    });

    // DELETE - Remove a collaboration item
    app.delete("/api/collaboration-section/items/:id", async (req, res) => {
      try {
        const { id } = req.params;

        const result = await CollaborationSectionCollection.updateOne(
          {},
          {
            $pull: { items: { id } },
            $set: { updatedAt: new Date() },
          }
        );

        if (result.modifiedCount === 0) {
          return res.status(404).send({
            success: false,
            message: "Collaboration item not found",
          });
        }

        const updatedSection = await CollaborationSectionCollection.findOne({});
        res.status(200).send({
          success: true,
          message: "Collaboration item deleted successfully",
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error deleting collaboration item:", error);
        res.status(500).send({
          success: false,
          message: "Failed to delete collaboration item",
          error: error.message,
        });
      }
    });

    // POST - Reset collaboration section to default
    app.post("/api/collaboration-section/reset", async (req, res) => {
      try {
        // Delete existing document
        await CollaborationSectionCollection.deleteMany({});

        // Insert fresh default data
        const resetData = { ...defaultCollaborationData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();

        await CollaborationSectionCollection.insertOne(resetData);

        const newSection = await CollaborationSectionCollection.findOne({});
        res.status(200).send({
          success: true,
          message: "Collaboration section reset to default successfully",
          data: newSection,
        });
      } catch (error) {
        console.error("Error resetting collaboration section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset collaboration section",
          error: error.message,
        });
      }
    });

    // ===============================

    // Testimonials API endpoints

    // GET all testimonials
    app.get("/api/testimonials", async (req, res) => {
      try {
        const testimonials = await TestimonialsSectionCollection.find(
          {}
        ).toArray();
        res.status(200).send({
          success: true,
          data: testimonials,
          message: "Testimonials fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching testimonials:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch testimonials",
          error: error.message,
        });
      }
    });

    // GET a single testimonial by ID
    app.get("/api/testimonials/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const testimonial = await TestimonialsSectionCollection.findOne({
          _id: new ObjectId(id),
        });

        if (!testimonial) {
          return res.status(404).send({
            success: false,
            message: "Testimonial not found",
          });
        }

        res.status(200).send({
          success: true,
          data: testimonial,
          message: "Testimonial fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching testimonial:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch testimonial",
          error: error.message,
        });
      }
    });

    // POST - Create a new testimonial
    app.post("/api/testimonials", async (req, res) => {
      try {
        const {
          quote,
          authorName,
          authorTitle,
          authorImage,
          isActive = true,
        } = req.body;

        // Validate required fields
        if (!quote || !authorName || !authorTitle) {
          return res.status(400).send({
            success: false,
            message: "Quote, author name, and author title are required",
          });
        }

        const newTestimonial = {
          quote,
          authorName,
          authorTitle,
          authorImage: authorImage || "",
          isActive: typeof isActive === "boolean" ? isActive : true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        const result = await TestimonialsSectionCollection.insertOne(
          newTestimonial
        );

        res.status(201).send({
          success: true,
          data: { ...newTestimonial, _id: result.insertedId },
          message: "Testimonial created successfully",
        });
      } catch (error) {
        console.error("Error creating testimonial:", error);
        res.status(500).send({
          success: false,
          message: "Failed to create testimonial",
          error: error.message,
        });
      }
    });

    // PUT - Update a testimonial
    app.put("/api/testimonials/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const { quote, authorName, authorTitle, authorImage, isActive } =
          req.body;

        // Validate required fields
        if (!quote || !authorName || !authorTitle) {
          return res.status(400).send({
            success: false,
            message: "Quote, author name, and author title are required",
          });
        }

        const updateData = {
          quote,
          authorName,
          authorTitle,
          authorImage: authorImage || "",
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        const result = await TestimonialsSectionCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: updateData }
        );

        if (result.matchedCount === 0) {
          return res.status(404).send({
            success: false,
            message: "Testimonial not found",
          });
        }

        const updatedTestimonial = await TestimonialsSectionCollection.findOne({
          _id: new ObjectId(id),
        });

        res.status(200).send({
          success: true,
          data: updatedTestimonial,
          message: "Testimonial updated successfully",
        });
      } catch (error) {
        console.error("Error updating testimonial:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update testimonial",
          error: error.message,
        });
      }
    });

    // DELETE - Remove a testimonial
    app.delete("/api/testimonials/:id", async (req, res) => {
      try {
        const { id } = req.params;

        const result = await TestimonialsSectionCollection.deleteOne({
          _id: new ObjectId(id),
        });

        if (result.deletedCount === 0) {
          return res.status(404).send({
            success: false,
            message: "Testimonial not found",
          });
        }

        res.status(200).send({
          success: true,
          message: "Testimonial deleted successfully",
        });
      } catch (error) {
        console.error("Error deleting testimonial:", error);
        res.status(500).send({
          success: false,
          message: "Failed to delete testimonial",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle testimonial active status
    app.patch("/api/testimonials/:id/toggle", async (req, res) => {
      try {
        const { id } = req.params;

        const testimonial = await TestimonialsSectionCollection.findOne({
          _id: new ObjectId(id),
        });

        if (!testimonial) {
          return res.status(404).send({
            success: false,
            message: "Testimonial not found",
          });
        }

        const newActiveStatus = !testimonial.isActive;

        await TestimonialsSectionCollection.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedTestimonial = await TestimonialsSectionCollection.findOne({
          _id: new ObjectId(id),
        });

        res.status(200).send({
          success: true,
          data: updatedTestimonial,
          message: `Testimonial ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
        });
      } catch (error) {
        console.error("Error toggling testimonial status:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle testimonial status",
          error: error.message,
        });
      }
    });

    // Default footer data structure with isActive flags
    const defaultFooterData = {
      topSection: {
        videoUrl: "https://youtu.be/VDVHbd3nNrM?si=atnpL-PwDDJ8DX6h",
        imageUrl: "assets/img/all-img/image-1.jpg",
        tooltipText: "play",
        logoText: "MeetAI",
        description:
          "Aithm is poised to revolutionize the way we live and work, offering unprecedented possibilities for innovation and efficiency.",
        socialLinks: [
          {
            platform: "facebook",
            url: "https://www.facebook.com/",
            isActive: true,
          },
          {
            platform: "instagram",
            url: "https://www.instagram.com/",
            isActive: true,
          },
          { platform: "twitter", url: "https://twitter.com/", isActive: true },
          {
            platform: "linkedin",
            url: "https://www.linkedin.com",
            isActive: true,
          },
        ],
      },
      middleSection: {
        logoUrl:
          "https://res.cloudinary.com/dpejluasa/image/upload/v1756099030/wzxvex4d9zzpycu7t30k.png",
        description:
          "Artificial Intelligence is a transformation field of computer science that empowers machines to perform",
        quickLinks: [
          { text: "Home", url: "index.html", isActive: true },
          { text: "About Us", url: "about.html", isActive: true },
          { text: "Gallery", url: "gallery.html", isActive: true },
          { text: "Portfolio", url: "portfolio.html", isActive: true },
          { text: "Developers", url: "team.html", isActive: true },
          { text: "Contact Us", url: "contact.html", isActive: true },
        ],
        contactInfo: {
          address: "175 5th Ave, New York, NY 10010, USA",
          email: "info@aithm.com",
          phone: "+1 840 841 25 69",
        },
      },
      bottomSection: {
        copyrightText: "Copyright© 2024 Aithm. All rights reserved.",
        legalLinks: [
          {
            text: "Term of services",
            url: "term-condition.html",
            isActive: true,
          },
          {
            text: "Privacy Policy",
            url: "privacy-policy.html",
            isActive: true,
          },
          { text: "Cookie Policy", url: "cookie-policy.html", isActive: true },
        ],
      },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET footer section data
    app.get("/api/footer-section", async (req, res) => {
      try {
        let footerSection = await footerSectionCollection.findOne({});

        // If no data exists, create default data
        if (!footerSection) {
          await footerSectionCollection.insertOne(defaultFooterData);
          footerSection = defaultFooterData;
        }

        res.status(200).send({
          success: true,
          data: footerSection,
          message: "Footer section data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching footer section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch footer section data",
          error: error.message,
        });
      }
    });

    // CREATE/UPDATE footer section data
    app.put("/api/footer-section", async (req, res) => {
      try {
        const { topSection, middleSection, bottomSection, isActive } = req.body;

        const footerSectionData = {
          topSection: topSection || defaultFooterData.topSection,
          middleSection: middleSection || defaultFooterData.middleSection,
          bottomSection: bottomSection || defaultFooterData.bottomSection,
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        // Check if a document already exists
        const existingSection = await footerSectionCollection.findOne({});
        if (existingSection) {
          // Update existing document
          await footerSectionCollection.updateOne(
            {},
            { $set: footerSectionData }
          );
        } else {
          // Create new document if one doesn't exist
          footerSectionData.createdAt = new Date();
          await footerSectionCollection.insertOne(footerSectionData);
        }

        // Fetch and return updated data
        const updatedSection = await footerSectionCollection.findOne({});
        res.status(200).send({
          success: true,
          message: "Footer section updated successfully",
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error updating footer section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update footer section data",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle footer active status
    app.patch("/api/footer-section/toggle", async (req, res) => {
      try {
        const existingSection = await footerSectionCollection.findOne({});
        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Footer section not found",
          });
        }

        const newActiveStatus = !existingSection.isActive;
        await footerSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedSection = await footerSectionCollection.findOne({});
        res.status(200).send({
          success: true,
          message: `Footer section ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error toggling footer section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle footer section status",
          error: error.message,
        });
      }
    });

    // POST - Reset footer section to default
    app.post("/api/footer-section/reset", async (req, res) => {
      try {
        // Delete existing document
        await footerSectionCollection.deleteMany({});

        // Insert fresh default data
        const resetData = { ...defaultFooterData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();
        await footerSectionCollection.insertOne(resetData);

        const newSection = await footerSectionCollection.findOne({});
        res.status(200).send({
          success: true,
          message: "Footer section reset to default successfully",
          data: newSection,
        });
      } catch (error) {
        console.error("Error resetting footer section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset footer section",
          error: error.message,
        });
      }
    });

    /*  */

    app.get("/item-orders", async (req, res) => {
      const userEmail = req.query.userEmail;
      const query = {};
      if (userEmail) {
        query.customerEmail = userEmail;
      }
      const cursor = itemsOrderCollection.find(query);
      const orders = await cursor.toArray();
      res.send(orders);
    });

    app.get("/item-order/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const order = await itemsOrderCollection.findOne(query);
      res.send(order);
    });

    app.delete("/item-order/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await itemsOrderCollection.deleteOne(query);
      if (result.deletedCount === 1) {
        res.send({ success: true });
      } else {
        res.status(404).send({ success: false, message: "Order not found" });
      }
    });
    // Update your existing update-payment-status endpoint
    // app.put("/item-update-payment-status/:id", async (req, res) => {
    //   try {
    //     const id = req.params.id;
    //     const update = req.body;

    //     if (!ObjectId.isValid(id)) {
    //       return res.status(400).json({ error: "Invalid order ID format" });
    //     }

    //     const filter = { _id: new ObjectId(id) };
    //     const updatedDoc = {
    //       $set: {
    //         paypalTransactionID: update.paypalTransactionID,
    //         payerEmail: update.payerEmail,
    //         captureTime: update.captureTime,
    //         paymentStatus: update.status,
    //         orderStatus: update.orderStatus,
    //         paymentMethod: update.paymentMethod,
    //         updatedAt: new Date(),
    //       },
    //     };

    //     const result = await itemsOrderCollection.updateOne(filter, updatedDoc);

    //     if (result.matchedCount === 0) {
    //       return res.status(404).json({
    //         error: "Order not found",
    //         matchedCount: result.matchedCount,
    //         modifiedCount: result.modifiedCount,
    //       });
    //     }

    //     // ✅ Respond to client first
    //     res.json({
    //       success: true,
    //       matchedCount: result.matchedCount,
    //       modifiedCount: result.modifiedCount,
    //       acknowledged: result.acknowledged,
    //       message:
    //         result.modifiedCount > 0
    //           ? "Order updated successfully"
    //           : "Order found but no changes applied",
    //     });

    //     // ✅ Continue in background: Fetch updated order and send confirmation email
    //     const order = await itemsOrderCollection.findOne(filter);

    //     if (order?.customerEmail) {
    //       const mailOptions = {
    //         from: process.env.MY_EMAIL,
    //         to: order.customerEmail,
    //         subject: `✅ Payment Successful - ${order.packageName}`,
    //         html: `
    //       <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; background: #ffffff; border: 1px solid #eaeaea; border-radius: 8px;">
    //         <h2 style="color: #28a745;">Payment Confirmed</h2>
    //         <p>Dear ${order.customerName || "Customer"},</p>
    //         <p>Thank you for your purchase! Your payment was successful and your order is now complete.</p>
    //         <hr>
    //         <h3>🧾 Order Summary</h3>
    //         <p><strong>Order ID:</strong> ${order.orderId}</p>
    //         <p><strong>Package:</strong> ${order.packageName}</p>
    //         <p><strong>Amount Paid:</strong> $${order.totalPrice} USD</p>
    //         <p><strong>Payment Method:</strong> ${order.paymentMethod}</p>
    //         ${
    //           order.MembershipValidity
    //             ? `<p><strong>Membership Validity:</strong> Until ${new Date(
    //                 order.MembershipValidity
    //               ).toLocaleDateString()}</p>`
    //             : ""
    //         }
    //         <hr>
    //         <p style="color: #888;">Thanks again!<br>Your Team</p>
    //       </div>
    //     `,
    //       };

    //       await transporter.sendMail(mailOptions);
    //       console.log("✅ Confirmation email sent to:", order.customerEmail);
    //     }
    //   } catch (error) {
    //     console.error("❌ Error updating status or sending email:", error);
    //     // No need to call res.json again since response is already sent
    //   }
    // });
    app.put("/item-update-payment-status/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const update = req.body;
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid order ID format" });
    }
    
    const filter = { _id: new ObjectId(id) };
    
    // First, get the order details to check if it has credits
    const order = await itemsOrderCollection.findOne(filter);
    
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }
    
    const updatedDoc = {
      $set: {
        paypalTransactionID: update.paypalTransactionID,
        payerEmail: update.payerEmail,
        captureTime: update.captureTime,
        paymentStatus: update.status,
        orderStatus: update.orderStatus,
        paymentMethod: update.paymentMethod,
        updatedAt: new Date(),
      },
    };
    
    const result = await itemsOrderCollection.updateOne(filter, updatedDoc);
    
    // If payment is successful and order has credits, update user balance
    if (update.status === "Paid" && order.credit) {
      try {
        // Update user's credit balance
        await usersCollection.updateOne(
          { UserEmail: order.customerEmail },
          { $inc: { currentBalance: Number(order.credit) } }
        );
        
        console.log(`Added ${order.credit} credits to user ${order.customerEmail}`);
      } catch (creditError) {
        console.error("Error updating user credits:", creditError);
        // We don't return an error here because the payment was successful
        // We just log the error for debugging
      }
    }
    
    // ✅ Respond to client first
    res.json({
      success: true,
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
      acknowledged: result.acknowledged,
      message: result.modifiedCount > 0
        ? "Order updated successfully"
        : "Order found but no changes applied",
    });
    
    // ✅ Continue in background: Send confirmation email
    if (order?.customerEmail) {
      const mailOptions = {
        from: process.env.MY_EMAIL,
        to: order.customerEmail,
        subject: `✅ Payment Successful - ${order.packageName}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; background: #ffffff; border: 1px solid #eaeaea; border-radius: 8px;">
            <h2 style="color: #28a745;">Payment Confirmed</h2>
            <p>Dear ${order.customerName || "Customer"},</p>
            <p>Thank you for your purchase! Your payment was successful and your order is now complete.</p>
            <hr>
            <h3>🧾 Order Summary</h3>
            <p><strong>Order ID:</strong> ${order.orderId}</p>
            <p><strong>Package:</strong> ${order.packageName}</p>
            <p><strong>Amount Paid:</strong> $${order.totalPrice} USD</p>
            <p><strong>Payment Method:</strong> ${order.paymentMethod}</p>
            ${order.credit ? `<p><strong>Credits Added:</strong> ${order.credit} credits</p>` : ''}
            
            <hr>
            <p style="color: #888;">Thanks again!<br>– Support Team</p>
          </div>
        `,
      };
      
      await transporter.sendMail(mailOptions);
      console.log("✅ Confirmation email sent to:", order.customerEmail);
    }
  } catch (error) {
    console.error("❌ Error updating status or sending email:", error);
    // No need to call res.json again since response is already sent
  }
});

    // Additional endpoint to verify order exists (for debugging)
    app.get("/verify-order/:id", async (req, res) => {
      try {
        const id = req.params.id;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ error: "Invalid order ID format" });
        }

        const filter = { _id: new ObjectId(id) };
        const order = await itemsOrderCollection.findOne(filter);

        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }

        res.json({
          found: true,
          orderId: order._id,
          currentStatus: {
            paymentStatus: order.paymentStatus,
            orderStatus: order.orderStatus,
            paymentMethod: order.paymentMethod,
          },
        });
      } catch (error) {
        console.error("Error verifying order:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    });

    /* paypal setting */
    app.get("/api/paypal-settings", async (req, res) => {
      try {
        // There should only be one document for PayPal settings
        const paypalSettings = await paypalCollection.findOne({});

        res.status(200).send({
          success: true,
          data: paypalSettings || {
            // Default PayPal settings if none exists in database
            clientId: "",
            mode: "sandbox", // or "live"
            currency: "USD",
            buttonStyles: {
              layout: "vertical",
              color: "blue",
              shape: "rect",
              label: "paypal",
            },
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        });
      } catch (error) {
        console.error("Error fetching PayPal settings:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch PayPal settings data",
        });
      }
    });

    // UPDATE PayPal settings
    app.put("/api/paypal-settings", async (req, res) => {
      try {
        let paypalSettingsData = req.body;

        // Remove _id field if present to avoid immutable field error
        if (paypalSettingsData._id) {
          const { _id, ...dataWithoutId } = paypalSettingsData;
          paypalSettingsData = dataWithoutId;
        }

        // Add updated timestamp
        paypalSettingsData.updatedAt = new Date();

        // Check if a document already exists
        const existingSettings = await paypalCollection.findOne({});

        if (existingSettings) {
          // Update existing document without modifying _id
          await paypalCollection.updateOne(
            { _id: existingSettings._id },
            { $set: paypalSettingsData }
          );
        } else {
          // Create new document if one doesn't exist
          paypalSettingsData.createdAt = new Date();
          await paypalCollection.insertOne(paypalSettingsData);
        }

        res.status(200).send({
          success: true,
          message: "PayPal settings updated successfully",
        });
      } catch (error) {
        console.error("Error updating PayPal settings:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update PayPal settings data",
          error: error.message,
        });
      }
    });

    // Endpoint to reset PayPal settings to default
    app.post("/api/paypal-settings/reset", async (req, res) => {
      try {
        // Delete existing document
        await paypalCollection.deleteMany({});

        // No need to insert default data - the GET endpoint will handle that

        res.status(200).send({
          success: true,
          message: "PayPal settings reset to default successfully",
        });
      } catch (error) {
        console.error("Error resetting PayPal settings:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset PayPal settings",
        });
      }
    });

    // TEST PayPal connection
    app.post("/api/paypal-settings/test-connection", async (req, res) => {
      try {
        const { clientId, clientSecret, mode } = req.body;

        // Here you would implement actual PayPal SDK connection test
        // This is a placeholder for demonstration
        const isValid =
          clientId && clientSecret && (mode === "sandbox" || mode === "live");

        if (isValid) {
          res.status(200).send({
            success: true,
            message: "Connection to PayPal API successful",
          });
        } else {
          res.status(400).send({
            success: false,
            message: "Invalid PayPal credentials or configuration",
          });
        }
      } catch (error) {
        console.error("Error testing PayPal connection:", error);
        res.status(500).send({
          success: false,
          message: "Failed to test PayPal connection",
          error: error.message,
        });
      }
    });

    /*Create a new collection for the CollaborationSection */

    const FooterSectionCollection = client
      .db("marketPlaceDB")
      .collection("FooterSection");
    // GET footer section data
    app.get("/api/footer-section", async (req, res) => {
      try {
        // There should only be one document for the footer section
        const footerSection = await FooterSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          data: footerSection || {
            // Default footer data if none exists in database
            logo: {
              src: "https://attherate.dev/host-image/uploads/1748934672_HuntCrow-Logo-1.png",
              alt: "Footer Logo",
            },
            description:
              "A Magical Tool to Optimize you content for the first know who you're targeting. Identify your target audience.",
            companyLinks: [
              { id: 1, text: "Sign in", url: "login.html" },
              { id: 2, text: "Register", url: "create-account.html" },
              { id: 3, text: "Pricing", url: "about.html" },
              { id: 4, text: "Privacy Policy", url: "about.html" },
              { id: 5, text: "Career", url: "career.html" },
            ],
            resourceLinks: [
              { id: 1, text: "AI writer", url: "about.html" },
              { id: 2, text: "Businesses AI", url: "about.html" },
              { id: 3, text: "AI Blog writer", url: "about.html" },
              { id: 4, text: "AI Content Creator", url: "about.html" },
              { id: 5, text: "AI Copy", url: "about.html" },
              { id: 6, text: "Article write", url: "blog.html" },
            ],
            newsletterTitle: "Social Info",
            newsletterPlaceholder: "Inter Your Email",
            socialLinks: [
              { id: 1, icon: "icon-social-1", url: "#" },
              { id: 2, icon: "icon-social-2", url: "#" },
              { id: 3, icon: "icon-social-3", url: "#" },
              { id: 4, icon: "icon-social-4", url: "#" },
              { id: 5, icon: "icon-social-5", url: "#" },
            ],
            copyright: "Copyright © 2025. All Rights Reserved.",
          },
        });
      } catch (error) {
        console.error("Error fetching footer section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch footer section data",
        });
      }
    });

    // UPDATE footer section data
    app.put("/api/footer-section", async (req, res) => {
      try {
        let footerSectionData = req.body;

        // Remove _id field if present to avoid immutable field error
        if (footerSectionData._id) {
          const { _id, ...dataWithoutId } = footerSectionData;
          footerSectionData = dataWithoutId;
        }

        // Add updated timestamp
        footerSectionData.updatedAt = new Date();

        // Check if a document already exists
        const existingSection = await FooterSectionCollection.findOne({});

        if (existingSection) {
          // Update existing document without modifying _id
          await FooterSectionCollection.updateOne(
            { _id: existingSection._id },
            { $set: footerSectionData }
          );
        } else {
          // Create new document if one doesn't exist
          footerSectionData.createdAt = new Date();
          await FooterSectionCollection.insertOne(footerSectionData);
        }

        res.status(200).send({
          success: true,
          message: "Footer section updated successfully",
        });
      } catch (error) {
        console.error("Error updating footer section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update footer section data",
          error: error.message,
        });
      }
    });

    // OPTIONAL: Endpoint to reset footer section to default
    app.post("/api/footer-section/reset", async (req, res) => {
      try {
        // Delete existing document
        await FooterSectionCollection.deleteMany({});

        // No need to insert default data - the GET endpoint will handle that

        res.status(200).send({
          success: true,
          message: "Footer section reset to default successfully",
        });
      } catch (error) {
        console.error("Error resetting footer section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset footer section",
        });
      }
    });

    /* Contact page */
    // Default contact page data
    const defaultContactData = {
      title: "Contact Us",
      subtitle: "Let's Start Working Together. Get in Touch",
      description:
        "Get in touch to discuss your employee wellbeing needs today. Please give us a call, drop us an email.",
      contactInfo: [
        {
          type: "phone",
          icon: "fi fi-tr-phone-call",
          value: "+012-3456-789102",
          label: "Phone",
        },
        {
          type: "email",
          icon: "fi fi-tr-envelope-dot",
          value: "support@example.com",
          label: "Email",
        },
      ],
      imageUrl:
        "https://img.freepik.com/free-vector/flat-design-illustration-customer-support_23-2148887720.jpg",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET contact page data
    app.get("/api/contact-page", async (req, res) => {
      try {
        let contactPage = await contactPageCollection.findOne({});
        // If no data exists, create default data
        if (!contactPage) {
          await contactPageCollection.insertOne(defaultContactData);
          contactPage = defaultContactData;
        }
        res.status(200).send({
          success: true,
          data: contactPage,
          message: "Contact page data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching contact page:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch contact page data",
          error: error.message,
        });
      }
    });

    // UPDATE contact page data
    app.put("/api/contact-page", async (req, res) => {
      try {
        const {
          title,
          subtitle,
          description,
          contactInfo,
          imageUrl,
          isActive,
        } = req.body;

        // Validate required fields
        if (!title) {
          return res.status(400).send({
            success: false,
            message: "Title is required",
          });
        }

        // Validate contactInfo if provided
        if (contactInfo && !Array.isArray(contactInfo)) {
          return res.status(400).send({
            success: false,
            message: "Contact info must be an array",
          });
        }

        const contactPageData = {
          title: title.trim(),
          subtitle: subtitle || "",
          description: description || "",
          contactInfo: contactInfo || defaultContactData.contactInfo,
          imageUrl: imageUrl || defaultContactData.imageUrl,
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        // Check if a document already exists
        const existingPage = await contactPageCollection.findOne({});
        if (existingPage) {
          // Update existing document
          await contactPageCollection.updateOne({}, { $set: contactPageData });
        } else {
          // Create new document if one doesn't exist
          contactPageData.createdAt = new Date();
          await contactPageCollection.insertOne(contactPageData);
        }

        // Fetch and return updated data
        const updatedPage = await contactPageCollection.findOne({});
        res.status(200).send({
          success: true,
          message: "Contact page updated successfully",
          data: updatedPage,
        });
      } catch (error) {
        console.error("Error updating contact page:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update contact page data",
          error: error.message,
        });
      }
    });

    // Optional: Reset contact page to default
    app.post("/api/contact-page/reset", async (req, res) => {
      try {
        // Delete existing document
        await contactPageCollection.deleteMany({});
        // Insert fresh default data
        const resetData = { ...defaultContactData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();
        await contactPageCollection.insertOne(resetData);
        const newPage = await contactPageCollection.findOne({});
        res.status(200).send({
          success: true,
          message: "Contact page reset to default successfully",
          data: newPage,
        });
      } catch (error) {
        console.error("Error resetting contact page:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset contact page",
          error: error.message,
        });
      }
    });

    // Route for handling contact form submissions to the supp
    app.post("/add-contact-message", async (req, res) => {
      try {
        const { name, email, message, subject, phone, messageStatus } =
          req.body;

        // Validate required fields
        if (!name || !email || !message || !subject || !phone) {
          return res.status(400).send({
            success: false,
            message: "All fields are required",
          });
        }

        // Create message object with timestamp
        const contactMessage = {
          name,
          email,
          message,
          subject,
          phone,
          messageStatus: messageStatus || "UnRead",
          createdAt: new Date(),
        };

        // Insert into supportMessageCollections
        const result = await supportMessageCollections.insertOne(
          contactMessage
        );

        res.status(200).send({
          success: true,
          message: "Message sent successfully",
          data: result,
        });
      } catch (error) {
        console.error("Error saving contact message:", error);
        res.status(500).send({
          success: false,
          message: "Failed to send message",
        });
      }
    });

    // GET all contact messages (for admin panel)
    app.get("/contact-messages", async (req, res) => {
      try {
        const messages = await supportMessageCollections
          .find({})
          .sort({ createdAt: -1 })
          .toArray();

        res.status(200).send({
          success: true,
          data: messages,
        });
      } catch (error) {
        console.error("Error fetching contact messages:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch contact messages",
        });
      }
    });

    // Update message status (Read/Unread)
    app.put("/contact-message/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const { messageStatus } = req.body;

        const result = await supportMessageCollections.updateOne(
          { _id: new ObjectId(id) },
          { $set: { messageStatus } }
        );

        res.status(200).send({
          success: true,
          message: "Message status updated successfully",
          data: result,
        });
      } catch (error) {
        console.error("Error updating contact message status:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update message status",
        });
      }
    });

    // Delete contact message
    app.delete("/contact-message/:id", async (req, res) => {
      try {
        const { id } = req.params;

        const result = await supportMessageCollections.deleteOne({
          _id: new ObjectId(id),
        });

        res.status(200).send({
          success: true,
          message: "Message deleted successfully",
          data: result,
        });
      } catch (error) {
        console.error("Error deleting contact message:", error);
        res.status(500).send({
          success: false,
          message: "Failed to delete message",
        });
      }
    });

    /* usersCollection */
    app.get("/api/user-profile", async (req, res) => {
      try {
        const { email } = req.query;
        if (!email) {
          return res.status(400).json({ error: "Email is required" });
        }

        const userProfile = await usersCollection.findOne({ UserEmail: email });
        if (!userProfile) {
          return res.status(404).json({ error: "User not found" });
        }

        // Return only necessary user information
        return res.json({
          userRole: userProfile.userRole,
          userName: userProfile.userName,
          profileURL: userProfile.profileURL,
          userEmail: userProfile.UserEmail,
          profileURL: userProfile.profileURL,
          id: userProfile._id,
        });
      } catch (error) {
        console.error("Error fetching user profile:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    });

    // Create new user with initial credits
    app.post("/api/create-user", async (req, res) => {
      try {
        const { userName, userEmail, profileURL } = req.body;
        // Check if user already exists
        const existingUser = await usersCollection.findOne({
          UserEmail: userEmail,
        });
        if (existingUser) {
          return res.status(400).json({ error: "User already exists" });
        }
        // New user document with initial credits
        const newUser = {
          userName: userName,
          UserEmail: userEmail,
          profileURL: profileURL || "https://placehold.co/60x40?text=Image",
          userRole: "member",
          userMembership: "free",
          currentBalance: 20,
          createdAt: new Date(),
        };
        const result = await usersCollection.insertOne(newUser);
        res.status(201).json({
          success: true,
          userId: result.insertedId,
          message: "User created successfully with 20 free credits",
        });
      } catch (error) {
        console.error("Error creating user:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    });

    app.get("/users", async (req, res) => {
      const userEmail = req.query.userEmail;
      const query = {};
      if (userEmail) {
        query.UserEmail = userEmail;
      }
      const cursor = usersCollection.find(query);
      const orders = await cursor.toArray();
      res.send(orders);
    });

    // GET /users/admins
    app.get("/users/admins", async (req, res) => {
      try {
        const admins = await usersCollection
          .find({ userRole: "Admin" })
          .toArray();
        res.status(200).json(admins);
      } catch (error) {
        res.status(500).json({ message: "Failed to fetch admin users", error });
      }
    });

    app.get("/user-profile", async (req, res) => {
      const userEmail = req.query.UserEmail;
      const query = {
        UserEmail: userEmail,
      };

      try {
        const cursor = usersCollection.find(query);
        const users = await cursor.toArray();
        res.send(users);
      } catch (error) {
        console.error("Error fetching user data:", error);
        res.status(500).send({ message: "Error fetching user data" });
      }
    });

    app.get("/user/:id", async (req, res) => {
      const id = req.params.id;
      if (!id || id.length !== 24) {
        return res.status(400).send("Invalid id format");
      }
      try {
        const query = { _id: ObjectId(id) };
        const user = await usersCollection.findOne(query);
        res.send(user);
      } catch (error) {
        console.error("Error fetching user:", error);
        res.status(500).send("Internal Server Error");
      }
    });

    app.put("/update-user/:id", async (req, res) => {
      const id = req.params.id;
      const edit = req.body;
      const filter = { _id: ObjectId(id) };
      const options = { upsert: true };
      const updatedDoc = {
        $set: {
          userName: edit.userName,
          profileURL: edit.profileURL,
          currentBalance: edit.currentBalance,
          userRole: edit.userRole,
          UserEmail: edit.UserEmail,
          address: edit.address,
          city: edit.city,
          country: edit.country,
        },
      };
      const result = await usersCollection.updateOne(
        filter,
        updatedDoc,
        options
      );
      res.send(result);
    });

    app.put("/update-user-profile/:id", async (req, res) => {
      const id = req.params.id;
      const edit = req.body;
      const filter = { _id: ObjectId(id) };
      const options = { upsert: true };
      const updatedDoc = {
        $set: {
          userName: edit.userName,
          aboutMe: edit.aboutMe,
          profileURL: edit.profileURL,
          address: edit.address,
          city: edit.city,
          country: edit.country,
          phone: edit.phone,
        },
      };
      const result = await usersCollection.updateOne(
        filter,
        updatedDoc,
        options
      );
      res.send(result);
    });
    // Update user endpoint
    app.put("/api/users/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const updates = req.body;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ error: "Invalid user ID format" });
        }

        const filter = { _id: new ObjectId(id) };
        const updateDoc = {
          $set: {
            userName: updates.userName,
            UserEmail: updates.UserEmail,
            userRole: updates.userRole,
            userMembership: updates.userMembership,
            currentBalance: updates.currentBalance,
            updatedAt: new Date(),
          },
        };

        const result = await usersCollection.updateOne(filter, updateDoc);

        if (result.matchedCount === 0) {
          return res.status(404).json({ error: "User not found" });
        }

        res.status(200).json({
          success: true,
          message: "User updated successfully",
          modifiedCount: result.modifiedCount,
        });
      } catch (error) {
        console.error("Error updating user:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    });

    // Delete user endpoint
    app.delete("/api/users/:id", async (req, res) => {
      try {
        const id = req.params.id;
        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ error: "Invalid user ID format" });
        }
        const filter = { _id: new ObjectId(id) };
        const result = await usersCollection.deleteOne(filter);
        if (result.deletedCount === 0) {
          return res.status(404).json({ error: "User not found" });
        }
        res.status(200).json({
          success: true,
          message: "User deleted successfully",
        });
      } catch (error) {
        console.error("Error deleting user:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    });
    // Update user credit balance after successful payment
app.put("/update-user-balance", async (req, res) => {
  try {
    const { userEmail, credit } = req.body;
    
    if (!userEmail || credit === undefined) {
      return res.status(400).json({
        success: false,
        message: "User email and credit amount are required"
      });
    }
    
    // Find the user
    const user = await usersCollection.findOne({ UserEmail: userEmail });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    
    // Convert credit to number if it's a string
    const creditToAdd = Number(credit);
    
    // Update user's currentBalance by adding the new credits
    const result = await usersCollection.updateOne(
      { UserEmail: userEmail },
      { $inc: { currentBalance: creditToAdd } }
    );
    
    if (result.modifiedCount > 0) {
      // Get the updated user to return the new balance
      const updatedUser = await usersCollection.findOne({ UserEmail: userEmail });
      
      return res.json({
        success: true,
        message: "User balance updated successfully",
        newBalance: updatedUser.currentBalance
      });
    } else {
      return res.status(500).json({
        success: false,
        message: "Failed to update user balance"
      });
    }
  } catch (error) {
    console.error("Error updating user balance:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
});

    /* Get user data */
    app.get("/user-data", async (req, res) => {
      const userEmail = req.query.userEmail;
      const query = {};
      if (userEmail) {
        query.userEmail = userEmail;
      }
      try {
        const cursor = usersCollection.find(query);
        const users = await cursor.toArray();
        res.send(users);
      } catch (error) {
        console.error("Error fetching user data:", error);
        res.status(500).send({ message: "Error fetching user data" });
      }
    });

    // Deduct user balance endpoint
    app.put("/users/deduct-balance", async (req, res) => {
      try {
        const { email, deductAmount } = req.body;

        if (!email || deductAmount === undefined) {
          return res.status(400).json({
            success: false,
            message: "Email and deduct amount are required",
          });
        }
        // Replace db.collection with client.db().collection
        const user = await client
          .db("marketPlaceDB")
          .collection("users")
          .findOne({ UserEmail: email });

        if (!user) {
          return res.status(404).json({
            success: false,
            message: "User not found",
          });
        }

        if (user.currentBalance < deductAmount) {
          return res.status(400).json({
            success: false,
            message: "Insufficient balance",
          });
        }

        // Replace db.collection with client.db().collection
        const result = await client
          .db("marketPlaceDB")
          .collection("users")
          .updateOne(
            { UserEmail: email },
            { $inc: { currentBalance: -deductAmount } }
          );

        if (result.modifiedCount > 0) {
          return res.json({
            success: true,
            message: "Balance deducted successfully",
            newBalance: user.currentBalance - deductAmount,
          });
        } else {
          return res.status(500).json({
            success: false,
            message: "Failed to update balance",
          });
        }
      } catch (error) {
        console.error("Error deducting balance:", error);
        res.status(500).json({
          success: false,
          message: "Server error",
        });
      }
    });

    // Update user membership after successful payment
    app.put("/update-user-membership", async (req, res) => {
      try {
        const { userEmail, MembershipValidity, userMembership } = req.body;

        if (!userEmail || !MembershipValidity) {
          return res
            .status(400)
            .json({ error: "User email and membership validity are required" });
        }

        const filter = { UserEmail: userEmail };
        const updateDoc = {
          $set: {
            MembershipValidity: MembershipValidity,
            userMembership: userMembership || "premium",
          },
        };

        const result = await usersCollection.updateOne(filter, updateDoc);

        if (result.matchedCount === 0) {
          return res.status(404).json({ error: "User not found" });
        }

        res.status(200).json({
          success: true,
          message: "User membership updated successfully",
        });
      } catch (error) {
        console.error("Error updating user membership:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    });

    /* packageCollections */

    app.post("/add-package", async (req, res) => {
      const package = req.body;
      const result = await packageCollections.insertOne(package);
      res.send(result);
    });

    app.get("/packages", async (req, res) => {
      const query = {};
      const cursor = packageCollections.find(query);
      const packages = await cursor.toArray();
      res.send(packages);
    });

    app.get("/package/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const package = await packageCollections.findOne(query);
      res.send(package);
    });

    app.put("/edit-package/:id", async (req, res) => {
      const id = req.params.id;
      const package = req.body;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updatedDoc = {
        $set: {
          packageName: package.packageName,
          price: package.price,
          credit: package.credit,
          pointOne: package.pointOne,
          pointTwo: package.pointTwo,
          pointThree: package.pointThree,
          pointFour: package.pointFour,
          pointFive: package.pointFive,
          pointSix: package.pointSix,
          pointSeven: package.pointSeven,
          pointEight: package.pointEight,
          pointNine: package.pointNine,
          pointTen: package.pointTen,
        },
      };

      const result = await packageCollections.updateOne(
        filter,
        updatedDoc,
        options
      );
      res.send(result);
    });

    /* Order */
    app.post("/new-order", async (req, res) => {
      const order = {
        ...req.body,
        createdAt: new Date(),
      };

      try {
        
        const result = await orderCollections.insertOne(order);
        

        // Send email to user
        const mailOptions = {
          from: process.env.MY_EMAIL,
          to: order.customerEmail,
          subject: `🎉 Order Confirmed - ${order.packageName}`,
          html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body {
              font-family: 'Segoe UI', sans-serif;
              background-color: #f4f4f4;
              margin: 0;
              padding: 0;
            }
            .container {
              background-color: #ffffff;
              margin: 40px auto;
              padding: 30px;
              max-width: 600px;
              border-radius: 8px;
              box-shadow: 0 0 10px rgba(0,0,0,0.05);
            }
            .header {
              text-align: center;
              padding-bottom: 20px;
              border-bottom: 1px solid #ddd;
            }
            .content {
              padding: 20px 0;
              color: #555;
            }
            .details {
              background-color: #f9f9f9;
              padding: 15px;
              border-radius: 5px;
              margin: 20px 0;
            }
            .details strong {
              display: inline-block;
              width: 140px;
            }
            .button {
              display: inline-block;
              padding: 12px 20px;
              margin-top: 20px;
              background-color: #007BFF;
              color: #fff;
              text-decoration: none;
              border-radius: 5px;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              font-size: 12px;
              color: #999;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>Order Confirmation</h2>
              <p>Hi ${order.customerName}, your order has been placed!</p>
            </div>
            <div class="content">
              <div class="details">
                <p><strong>Order ID:</strong> ${order.orderId}</p>
                <p><strong>Package Name:</strong> ${order.packageName}</p>
                <p><strong>Price:</strong> $${order.packagePrice}</p>
                <p><strong>Processing Fee:</strong> $${order.processingFee}</p>
                <p><strong>Total Price:</strong> $${order.totalPrice}</p>
                <p><strong>Order Date:</strong> ${order.orderDate}</p>
                <p><strong>Payment Status:</strong> ${order.paymentStatus}</p>
              </div>
              <p>If this wasn't you, please contact our support team immediately.</p>
            </div>
            <div class="footer">
              <p>Thank you for choosing us!<br> Support Team</p>
            </div>
          </div>
        </body>
        </html>
      `,
        };

        await transporter.sendMail(mailOptions);

        res.send(result);
      } catch (error) {
        console.error("Error placing order or sending email:", error);
        res.status(500).send({ error: "Failed to place order or send email" });
      }
    });

    app.get("/orders", async (req, res) => {
      const userEmail = req.query.userEmail;
      const query = {};
      if (userEmail) {
        query.customerEmail = userEmail;
      }
      const cursor = orderCollections.find(query);
      const orders = await cursor.toArray();
      res.send(orders);
    });

    app.get("/order/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const order = await orderCollections.findOne(query);
      res.send(order);
    });

    app.delete("/order/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await orderCollections.deleteOne(query);
      if (result.deletedCount === 1) {
        res.send({ success: true });
      } else {
        res.status(404).send({ success: false, message: "Order not found" });
      }
    });

    // Update your existing update-payment-status
    // app.put("/update-payment-status/:id", async (req, res) => {
    //   try {
    //     const id = req.params.id;
    //     const update = req.body;

    //     const filter = { _id: ObjectId(id) };
    //     const options = { upsert: true };
    //     const updatedDoc = {
    //       $set: {
    //         paypalTransactionID: update.paypalTransactionID,
    //         payerEmail: update.payerEmail,
    //         captureTime: update.captureTime,
    //         paymentStatus: update.status,
    //         orderStatus: update.orderStatus,
    //         paymentMethod: update.paymentMethod,
    //         MembershipValidity: update.MembershipValidity,
    //       },
    //     };

    //     const result = await orderCollections.updateOne(
    //       filter,
    //       updatedDoc,
    //       options
    //     );

    //     // ✅ Respond immediately to client
    //     res.send(result);

    //     // ✅ Now fetch order data to send email
    //     const order = await orderCollections.findOne({ _id: ObjectId(id) });

    //     // ✅ Send confirmation email
    //     const mailOptions = {
    //       from: process.env.MY_EMAIL,
    //       to: order.customerEmail,
    //       subject: `✅ Payment Successful - ${order.packageName}`,
    //       html: `
    //     <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; background: #ffffff; border: 1px solid #eaeaea; border-radius: 8px;">
    //       <h2 style="color: #28a745;">Payment Confirmed</h2>
    //       <p>Dear ${order.customerName},</p>
    //       <p>Thank you for your purchase! Your payment was successful and your order is now complete.</p>
    //       <hr>
    //       <h3>🧾 Order Summary</h3>
    //       <p><strong>Order ID:</strong> ${order.orderId}</p>
    //       <p><strong>Package:</strong> ${order.packageName}</p>
    //       <p><strong>Amount Paid:</strong> $${order.totalPrice} USD</p>
    //       <p><strong>Payment Method:</strong> PayPal</p>
    //       <p><strong>Membership Validity:</strong> Until ${new Date(
    //         order.MembershipValidity
    //       ).toLocaleDateString()}</p>
    //       <hr>
          
    //       <p style="color: #888;">Thanks again!<br>– Support Team</p>
    //     </div>
    //   `,
    //     };

    //     await transporter.sendMail(mailOptions);
    //   } catch (error) {
    //     console.error("Error updating payment status or sending email:", error);
    //     // Don’t send error to client again since it’s already responded
    //   }
    // });
    app.put("/update-payment-status/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const update = req.body;
    const filter = { _id: ObjectId(id) };
    const options = { upsert: true };
    
    // First, get the order details to check if it has credits
    const order = await orderCollections.findOne(filter);
    
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }
    
    const updatedDoc = {
      $set: {
        paypalTransactionID: update.paypalTransactionID,
        payerEmail: update.payerEmail,
        captureTime: update.captureTime,
        paymentStatus: update.status,
        orderStatus: update.orderStatus,
        paymentMethod: update.paymentMethod,
        MembershipValidity: update.MembershipValidity,
      },
    };
    
    const result = await orderCollections.updateOne(filter, updatedDoc, options);
    
    // If payment is successful and order has credits, update user balance
    if (update.status === "Paid" && order.credit) {
      try {
        // Update user's credit balance
        await usersCollection.updateOne(
          { UserEmail: order.customerEmail },
          { $inc: { currentBalance: Number(order.credit) } }
        );
        
        console.log(`Added ${order.credit} credits to user ${order.customerEmail}`);
      } catch (creditError) {
        console.error("Error updating user credits:", creditError);
        // We don't return an error here because the payment was successful
        // We just log the error for debugging
      }
    }
    
    // ✅ Respond immediately to client
    res.send(result);
    
    // ✅ Now send confirmation email
    const mailOptions = {
      from: process.env.MY_EMAIL,
      to: order.customerEmail,
      subject: `✅ Payment Successful - ${order.packageName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; background: #ffffff; border: 1px solid #eaeaea; border-radius: 8px;">
          <h2 style="color: #28a745;">Payment Confirmed</h2>
          <p>Dear ${order.customerName},</p>
          <p>Thank you for your purchase! Your payment was successful and your order is now complete.</p>
          <hr>
          <h3>🧾 Order Summary</h3>
          <p><strong>Order ID:</strong> ${order.orderId}</p>
          <p><strong>Package:</strong> ${order.packageName}</p>
          <p><strong>Amount Paid:</strong> $${order.totalPrice} USD</p>
          <p><strong>Payment Method:</strong> PayPal</p>
          ${order.credit ? `<p><strong>Credits Added:</strong> ${order.credit} credits</p>` : ''}
         
          <hr>
          
          <p style="color: #888;">Thanks again!<br>– Support Team</p>
        </div>
      `,
    };
    
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error("Error updating payment status or sending email:", error);
    // Don't send error to client again since it's already responded
  }
});

    app.get("/order-by-id", async (req, res) => {
      const paymentId = req.query.paymentId;
      const query = { paymentId: paymentId };

      try {
        const order = await orderCollections.findOne(query);
        if (!order) {
          return res.status(404).send({ error: "Order not found" });
        }
        res.send(order);
      } catch (error) {
        console.error("Error fetching order by orderId", error);
        res
          .status(500)
          .send({ error: "An error occurred while fetching the order" });
      }
    });

    app.put("/payment-cancelled/:id", async (req, res) => {
      const id = req.params.id;
      const updateOrder = req.body;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updatedDoc = {
        $set: {
          paymentStatus: updateOrder.paymentStatus,
        },
      };
      const result = await orderCollections.updateOne(
        filter,
        updatedDoc,
        options
      );
      res.send(result);
    });

    app.put("/payment-received/:id", async (req, res) => {
      const id = req.params.id;
      const updateOrder = req.body;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updatedDoc = {
        $set: {
          paymentStatus: updateOrder.paymentStatus,
        },
      };

      const result = await orderCollections.updateOne(
        filter,
        updatedDoc,
        options
      );
      res.send(result);
    });

    /* supportMessageCollections */
    app.post("/new-support-message", async (req, res) => {
      try {
        const ticketData = req.body;
        const result = await supportMessageCollections.insertOne(ticketData);

        // Create transporter using environment variables
        const transporter = nodemailer.createTransport({
          host: "smtp.gmail.com",
          port: 587,
          secure: false,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        // Email to admin
        const adminEmailOptions = {
          from: process.env.MY_EMAIL,
          to: process.env.SUPPORT_EMAIL,
          subject: `New Support Ticket: ${ticketData.subject}`,
          html: `
        <div style="font-family: AFrial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="color: #2563eb;">New Support Ticket</h2>
          <div style="background-color: #f0f7ff; padding: 12px; border-left: 4px solid #2563eb; margin-bottom: 20px;">
            <h3 style="margin-top: 0; color: #1e40af;">Subject: ${
              ticketData.subject
            }</h3>
          </div>
          <p><strong>From:</strong> ${ticketData.ticketUserName} (${
            ticketData.ticketUserEmail
          })</p>
        
          <p><strong>Message:</strong></p>
          <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 10px 0; border: 1px solid #e5e7eb;">
            ${ticketData.message}
          </div>
          <p><strong>Status:</strong> ${ticketData.ticketStatus}</p>
          <p><strong>Created At:</strong> ${new Date(
            ticketData.createdAt
          ).toLocaleString()}</p>
        </div>
      `,
        };

        // Email to user
        const userEmailOptions = {
          from: process.env.MY_EMAIL,
          to: ticketData.ticketUserEmail,
          subject: `Support Ticket Received: ${ticketData.subject}`,
          html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="color: #2563eb;">Your Support Ticket Has Been Received</h2>
          <div style="background-color: #f0f7ff; padding: 12px; border-left: 4px solid #2563eb; margin-bottom: 20px;">
            <h3 style="margin-top: 0; color: #1e40af;">Subject: ${
              ticketData.subject
            }</h3>
          </div>
          <p>Dear ${ticketData.ticketUserName},</p>
          <p>Thank you for contacting our support team. Your ticket has been received and will be addressed by our team as soon as possible.</p>
          <p><strong>Your Message:</strong></p>
          <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 10px 0; border: 1px solid #e5e7eb;">
            ${ticketData.message}
          </div>
          <p><strong>Ticket Status:</strong> ${ticketData.ticketStatus}</p>
          <p><strong>Created At:</strong> ${new Date(
            ticketData.createdAt
          ).toLocaleString()}</p>
          <p>We'll notify you when there are updates to your ticket.</p>
        
        </div>
      `,
        };

        // Send both emails
        await transporter.sendMail(adminEmailOptions);
        await transporter.sendMail(userEmailOptions);

        res.status(200).send({
          success: true,
          message: "Support ticket created and notifications sent",
          result,
        });
      } catch (error) {
        console.error("Error creating support ticket:", error);
        res.status(500).send({
          success: false,
          message: "Failed to create support ticket",
          error: error.message,
        });
      }
    });
    // Second endpoint - Admin responding to a support ticket
    app.post("/admin-support-response", async (req, res) => {
      try {
        const {
          ticketId,
          responseMessage,
          adminName,
          adminEmail,
          userEmail,
          userName,
          subject,
          originalMessage,
          updatedStatus,
        } = req.body;

        // Update the ticket in the database
        const updateResult = await supportMessageCollections.updateOne(
          { _id: new ObjectId(ticketId) },
          {
            $push: {
              responses: {
                message: responseMessage,
                adminName: adminName,
                adminEmail: adminEmail,
                createdAt: new Date(),
              },
            },
            $set: {
              ticketStatus: updatedStatus || "in-progress",
              updatedAt: new Date(),
            },
          }
        );

        // Create transporter for sending emails
        const transporter = nodemailer.createTransport({
          host: "smtp.gmail.com",
          port: 587,
          secure: false,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        // Send email notification to the user
        const userEmailOptions = {
          from: smtpConfig.myEmail,
          to: userEmail,
          subject: `Update on Your Support Ticket: ${subject}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
              <h2 style="color: #2563eb;">Support Ticket Update</h2>
              <div style="background-color: #f0f7ff; padding: 12px; border-left: 4px solid #2563eb; margin-bottom: 20px;">
                <h3 style="margin-top: 0; color: #1e40af;">Subject: ${subject}</h3>
              </div>
              <p>Dear ${userName},</p>
              <p>We have an update on your support ticket.</p>
              
              <p><strong>Your Original Message:</strong></p>
              <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 10px 0; border: 1px solid #e5e7eb;">
                ${originalMessage}
              </div>
              
              <p><strong>Response from ${adminName}:</strong></p>
              <div style="background-color: #f0f9ff; padding: 15px; border-radius: 5px; margin: 10px 0; border: 1px solid #bae6fd;">
                ${responseMessage}
              </div>
              
              <p><strong>Ticket Status:</strong> ${
                updatedStatus || "In Progress"
              }</p>
              <p><strong>Updated At:</strong> ${new Date().toLocaleString()}</p>
             
              <p style="margin-top: 20px; font-size: 14px; color: #6b7280;">If you need further assistance, you can reply to this ticket from your dashboard.</p>
            </div>
          `,
        };

        // Send notification copy to admin team
        const adminEmailOptions = {
          from: process.env.MY_EMAIL,
          to: process.env.SUPPORT_EMAIL,
          subject: `[COPY] Response to Support Ticket: ${subject}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
              <h2 style="color: #2563eb;">Support Ticket Response Copy</h2>
              <div style="background-color: #f0f7ff; padding: 12px; border-left: 4px solid #2563eb; margin-bottom: 20px;">
                <h3 style="margin-top: 0; color: #1e40af;">Subject: ${subject}</h3>
              </div>
              <p><strong>Admin:</strong>  (${adminEmail})</p>
              <p><strong>User:</strong> (${userEmail})</p>
              
              <p><strong>Original User Message:</strong></p>
              <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 10px 0; border: 1px solid #e5e7eb;">
                ${originalMessage}
              </div>
              
              <p><strong>Admin Response:</strong></p>
              <div style="background-color: #f0f9ff; padding: 15px; border-radius: 5px; margin: 10px 0; border: 1px solid #bae6fd;">
                ${responseMessage}
              </div>
              
              <p><strong>Ticket Status:</strong> ${
                updatedStatus || "In Progress"
              }</p>
              <p><strong>Updated At:</strong> ${new Date().toLocaleString()}</p>
             
            </div>
          `,
        };

        // Send the emails
        await transporter.sendMail(userEmailOptions);
        await transporter.sendMail(adminEmailOptions);

        res.status(200).send({
          success: true,
          message: "Response added to ticket and notifications sent",
          result: updateResult,
        });
      } catch (error) {
        console.error("Error responding to support ticket:", error);
        res.status(500).send({
          success: false,
          message: "Failed to respond to support ticket",
          error: error.message,
        });
      }
    });
    // Second endpoint - Admin responding to a support ticket
    app.post("/admin-support-response", async (req, res) => {
      try {
        const {
          ticketId,
          responseMessage,
          adminName,
          adminEmail,
          userEmail,
          userName,
          subject,
          updatedStatus,
        } = req.body;

        // Update the ticket in the database
        const updateResult = await supportMessageCollections.updateOne(
          { _id: new ObjectId(ticketId) },
          {
            $push: {
              responses: {
                message: responseMessage,
                adminName: adminName,
                adminEmail: adminEmail,
                createdAt: new Date(),
              },
            },
            $set: {
              ticketStatus: updatedStatus || "in-progress",
              updatedAt: new Date(),
            },
          }
        );

        // Create transporter for sending emails
        const transporter = nodemailer.createTransport({
          host: "smtp.gmail.com",
          port: 587,
          secure: false,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        // Send email notification to the user
        const userEmailOptions = {
          from: process.env.MY_EMAIL,
          to: userEmail,
          subject: `Update on Your Support Ticket: ${subject}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
              <h2 style="color: #2563eb;">Support Ticket Update</h2>
              <p>Dear ${userName},</p>
              <p>We have an update on your support ticket regarding "${subject}".</p>
              <p><strong>Response from ${adminName}:</strong></p>
              <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 10px 0;">
                ${responseMessage}
              </div>
              <p><strong>Ticket Status:</strong> ${
                updatedStatus || "In Progress"
              }</p>
              <p><strong>Updated At:</strong> ${new Date().toLocaleString()}</p>
             
              <p style="margin-top: 20px; font-size: 14px; color: #6b7280;">If you need further assistance, you can reply to this ticket from your dashboard.</p>
            </div>
          `,
        };

        // Send notification copy to admin team
        const adminEmailOptions = {
          from: process.env.MY_EMAIL,
          to: process.env.SUPPORT_EMAIL,
          subject: `[COPY] Response to Support Ticket: ${subject}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
              <h2 style="color: #2563eb;">Support Ticket Response Copy</h2>
              <p><strong>Admin:</strong> ${adminName} (${adminEmail})</p>
              <p><strong>User:</strong> ${userName} (${userEmail})</p>
              <p><strong>Subject:</strong> ${subject}</p>
              <p><strong>Response Message:</strong></p>
              <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 10px 0;">
                ${responseMessage}
              </div>
              <p><strong>Ticket Status:</strong> ${
                updatedStatus || "In Progress"
              }</p>
              <p><strong>Updated At:</strong> ${new Date().toLocaleString()}</p>
            </div>
          `,
        };

        // Send the emails
        await transporter.sendMail(userEmailOptions);
        await transporter.sendMail(adminEmailOptions);

        res.status(200).send({
          success: true,
          message: "Response added to ticket and notifications sent",
          result: updateResult,
        });
      } catch (error) {
        console.error("Error responding to support ticket:", error);
        res.status(500).send({
          success: false,
          message: "Failed to respond to support ticket",
          error: error.message,
        });
      }
    });

    app.get("/support-messages", async (req, res) => {
      const userEmail = req.query.userEmail;
      const query = {};
      if (userEmail) {
        query.ticketUserEmail = userEmail;
      }
      const cursor = supportMessageCollections.find(query);
      const ticket = await cursor.toArray();
      res.send(ticket);
    });

    app.get("/support-message/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const order = await supportMessageCollections.findOne(query);
      res.send(order);
    });

    app.put("/support-message-status/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const updateData = req.body;
        const filter = { _id: new ObjectId(id) };
        const options = { upsert: false };

        const currentTicket = await supportMessageCollections.findOne(filter);
        if (!currentTicket) {
          return res.status(404).send({ message: "Ticket not found" });
        }

        const updatedDoc = {
          $set: {
            ticketStatus: updateData.ticketStatus,
            adminMessage: updateData.adminMessage,
            userMessage: updateData.userMessage,
          },
        };

        const result = await supportMessageCollections.updateOne(
          filter,
          updatedDoc,
          options
        );

        // ==== Notify user if admin replied ====
        const oldAdminCount = (currentTicket.adminMessage || []).length;
        const newAdminCount = (updateData.adminMessage || []).length;

        if (newAdminCount > oldAdminCount) {
          const newAdminMsg =
            updateData.adminMessage[updateData.adminMessage.length - 1];

          await sendTicketResponseEmail(
            currentTicket.ticketUserEmail,
            currentTicket.subject,
            newAdminMsg.message,
            id,
            updateData.ticketStatus
          );
        }

        // ==== Notify admin if user replied ====
        const oldUserCount = (currentTicket.userMessage || []).length;
        const newUserCount = (updateData.userMessage || []).length;

        if (newUserCount > oldUserCount) {
          const newUserMsg =
            updateData.userMessage[updateData.userMessage.length - 1];

          await sendUserReplyToAdminEmail(
            process.env.SMTP_USER,
            currentTicket.subject,
            newUserMsg.message,
            id,
            updateData.ticketStatus,
            currentTicket.ticketUserEmail
          );
        }

        res.send({ message: "Ticket updated successfully", result });
      } catch (error) {
        console.error("Error updating ticket:", error);
        res.status(500).send({
          message: "Failed to update ticket",
          error: error.message,
        });
      }
    });

    async function sendTicketResponseEmail(
      userEmail,
      subject,
      messageContent,
      ticketId,
      status
    ) {
      try {
        const mailOptions = {
          from: process.env.SMTP_USER,
          to: userEmail,
          subject: `[${status.toUpperCase()}] Response to your support ticket: ${subject}`,
          html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Support Ticket Update</h2>
          <p><strong>Subject:</strong> ${subject}</p>
          <p><strong>Status:</strong> ${status}</p>
          <p><strong>Ticket ID:</strong> ${ticketId}</p>
          <div style="background-color: #f1f5f9; padding: 15px; border-left: 4px solid #2563eb; margin: 15px 0;">
            <p>${messageContent}</p>
          </div>
          <p>You can reply to this email or log in to continue the conversation.</p>
        </div>
      `,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log("Admin reply sent to user:", info.messageId);
        return info;
      } catch (error) {
        console.error("Failed to send admin reply to user:", error);
        throw error;
      }
    }

    async function sendUserReplyToAdminEmail(
      adminEmail,
      subject,
      userMessage,
      ticketId,
      status,
      userEmail
    ) {
      try {
        const mailOptions = {
          from: process.env.SMTP_USER,
          to: adminEmail,
          subject: `[User Reply - ${status.toUpperCase()}] ${subject}`,
          html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>User replied to support ticket</h2>
          <p><strong>User Email:</strong> ${userEmail}</p>
          <p><strong>Ticket ID:</strong> ${ticketId}</p>
          <p><strong>Status:</strong> ${status}</p>
          <div style="background-color: #f1f5f9; padding: 15px; border-left: 4px solid #2563eb; margin: 15px 0;">
            <p>${userMessage}</p>
          </div>
          <p>Please check the admin panel to reply.</p>
        </div>
      `,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log("User reply email sent to admin:", info.messageId);
        return info;
      } catch (error) {
        console.error("Failed to send user reply to admin:", error);
        throw error;
      }
    }


    // Add these endpoints inside your run() function after the existing endpoints

// Deduct credit endpoint for thumbnail generation
app.post("/api/deduct-credit", async (req, res) => {
  try {
    const { userEmail } = req.body;
    
    if (!userEmail) {
      return res.status(400).json({
        success: false,
        message: "User email is required"
      });
    }
    
    // Find the user
    const user = await usersCollection.findOne({ UserEmail: userEmail });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    
    // Check if user has enough credits
    if (user.currentBalance <= 0) {
      return res.status(400).json({
        success: false,
        message: "Insufficient credits"
      });
    }
    
    // Deduct one credit
    const result = await usersCollection.updateOne(
      { UserEmail: userEmail },
      { $inc: { currentBalance: -1 } }
    );
    
    if (result.modifiedCount > 0) {
      return res.json({
        success: true,
        message: "Credit deducted successfully",
        newBalance: user.currentBalance - 1
      });
    } else {
      return res.status(500).json({
        success: false,
        message: "Failed to deduct credit"
      });
    }
  } catch (error) {
    console.error("Error deducting credit:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
});

// Refund credit endpoint for thumbnail generation failure
app.post("/api/refund-credit", async (req, res) => {
  try {
    const { userEmail } = req.body;
    
    if (!userEmail) {
      return res.status(400).json({
        success: false,
        message: "User email is required"
      });
    }
    
    // Find the user
    const user = await usersCollection.findOne({ UserEmail: userEmail });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    
    // Refund one credit
    const result = await usersCollection.updateOne(
      { UserEmail: userEmail },
      { $inc: { currentBalance: 1 } }
    );
    
    if (result.modifiedCount > 0) {
      return res.json({
        success: true,
        message: "Credit refunded successfully",
        newBalance: user.currentBalance + 1
      });
    } else {
      return res.status(500).json({
        success: false,
        message: "Failed to refund credit"
      });
    }
  } catch (error) {
    console.error("Error refunding credit:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
});

// Add endpoint to save thumbnail to user gallery
app.post("/api/save-thumbnail", async (req, res) => {
  try {
    const { userEmail, thumbnail } = req.body;
    
    if (!userEmail || !thumbnail) {
      return res.status(400).json({
        success: false,
        message: "User email and thumbnail data are required"
      });
    }
    
    // Find the user
    const user = await usersCollection.findOne({ UserEmail: userEmail });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    
    // Create a thumbnails collection if it doesn't exist
    const thumbnailsCollection = client.db("marketPlaceDB").collection("thumbnails");
    
    // Save the thumbnail with user reference
    const thumbnailData = {
      ...thumbnail,
      userEmail: userEmail,
      createdAt: new Date()
    };
    
    const result = await thumbnailsCollection.insertOne(thumbnailData);
    
    res.status(201).json({
      success: true,
      message: "Thumbnail saved successfully",
      thumbnailId: result.insertedId
    });
  } catch (error) {
    console.error("Error saving thumbnail:", error);
    res.status(500).json({
      success: false,
      message: "Failed to save thumbnail",
      error: error.message
    });
  }
});

// Add endpoint to get user thumbnails
app.get("/api/user-thumbnails", async (req, res) => {
  try {
    const { userEmail } = req.query;
    
    if (!userEmail) {
      return res.status(400).json({
        success: false,
        message: "User email is required"
      });
    }
    
    // Create a thumbnails collection if it doesn't exist
    const thumbnailsCollection = client.db("marketPlaceDB").collection("thumbnails");
    
    // Get user's thumbnails sorted by creation date (newest first)
    const thumbnails = await thumbnailsCollection
      .find({ userEmail })
      .sort({ createdAt: -1 })
      .toArray();
    
    res.json({
      success: true,
      thumbnails: thumbnails
    });
  } catch (error) {
    console.error("Error fetching user thumbnails:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch thumbnails",
      error: error.message
    });
  }
});
  } finally {
  }
}

run().catch(console.dir);

app.get("/", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Marketplace Server</title>
        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
                font-family: 'Arial', sans-serif;
            }

            body {
                background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
                min-height: 100vh;
                display: flex;
                justify-content: center;
                align-items: center;
            }

            .container {
                background: white;
                padding: 2rem;
                border-radius: 10px;
                box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1);
                text-align: center;
                max-width: 90%;
                width: 500px;
            }

            .status-icon {
                width: 80px;
                height: 80px;
                background: #4CAF50;
                border-radius: 50%;
                margin: 0 auto 1.5rem;
                display: flex;
                justify-content: center;
                align-items: center;
            }

            .status-icon::after {
                content: "✓";
                color: white;
                font-size: 2.5rem;
            }

            h1 {
                color: #333;
                margin-bottom: 1rem;
                font-size: 2rem;
            }

            .status-message {
                color: #666;
                font-size: 1.2rem;
                margin-bottom: 1.5rem;
            }

            .server-info {
                background: #f8f9fa;
                padding: 1rem;
                border-radius: 5px;
                margin-top: 1.5rem;
            }

            .server-info p {
                color: #888;
                font-size: 0.9rem;
                margin: 0.5rem 0;
            }

            @keyframes pulse {
                0% { transform: scale(1); }
                50% { transform: scale(1.05); }
                100% { transform: scale(1); }
            }

            .status-icon {
                animation: pulse 2s infinite;
            }

            @media (max-width: 480px) {
                .container {
                    padding: 1.5rem;
                }

                h1 {
                    font-size: 1.5rem;
                }

                .status-message {
                    font-size: 1rem;
                }
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="status-icon"></div>
            <h1>Server</h1>
            <div class="status-message">
                Running Server
            </div>
            <div class="server-info">
                <p>Status: Active</p>
                <p>Last Updated: <span id="timestamp"></span></p>
            </div>
        </div>

        <script>
            function updateTimestamp() {
                const timestamp = new Date().toLocaleString();
                document.getElementById('timestamp').textContent = timestamp;
            }
            updateTimestamp();
            setInterval(updateTimestamp, 1000);
        </script>
    </body>
    </html>
  `);
});

app.listen(port, () => {
  console.log("Listing to Port", port);
});
