const { setGlobalOptions } = require("firebase-functions");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onRequest } = require("firebase-functions/v2/https");
const { onCall } = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");
const nodemailer = require("nodemailer");
const axios = require("axios");

// Initialize Firebase Admin
const app = initializeApp();
const db = getFirestore();
const auth = getAuth();

// For cost control
setGlobalOptions({ maxInstances: 10 });

// Daily check for expiring food items and send notifications
exports.checkExpiringItems = onSchedule({
  schedule: "every 24 hours",
  timeZone: "America/New_York", // Adjust to your preferred timezone
}, async (event) => {
  try {
    logger.info("Starting daily expiry check");
    
    const today = new Date();
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(today.getDate() + 3);
    
    // Query for items expiring in the next 3 days
    const snapshot = await db.collection("foodItems")
      .where("expiryDate", ">", today)
      .where("expiryDate", "<=", threeDaysFromNow)
      .get();
    
    if (snapshot.empty) {
      logger.info("No expiring items found");
      return;
    }
    
    // Group items by user for notifications
    const userItems = {};
    
    snapshot.forEach(doc => {
      const item = doc.data();
      if (!userItems[item.userId]) {
        userItems[item.userId] = [];
      }
      userItems[item.userId].push({
        id: doc.id,
        name: item.name,
        expiryDate: item.expiryDate.toDate()
      });
    });
    
    // Send notifications to each user
    for (const userId in userItems) {
      await sendExpiryNotification(userId, userItems[userId]);
    }
    
    logger.info("Completed daily expiry check");
  } catch (error) {
    logger.error("Error in checkExpiringItems:", error);
  }
});

// Function to send email notifications
async function sendExpiryNotification(userId, items) {
  try {
    // Get user email
    const userRecord = await auth.getUser(userId);
    const email = userRecord.email;
    
    if (!email) {
      logger.warn(`No email found for user ${userId}`);
      return;
    }
    
    // Create email content
    const itemsList = items.map(item => {
      const expiryDate = new Date(item.expiryDate).toLocaleDateString();
      return `<li>${item.name} - Expires on ${expiryDate}</li>`;
    }).join('');
    
    const emailContent = `
      <h2>Food Expiry Alert</h2>
      <p>The following items in your SmartPantry are expiring soon:</p>
      <ul>${itemsList}</ul>
      <p>Log in to your SmartPantry account to see recipe suggestions using these ingredients!</p>
    `;
    
    // Send email using nodemailer (configure with your email service)
    // Note: In production, use environment variables for email credentials
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });
    
    await transporter.sendMail({
      from: '"SmartPantry" <noreply@smartpantry.com>',
      to: email,
      subject: "SmartPantry: Items Expiring Soon",
      html: emailContent
    });
    
    logger.info(`Notification sent to ${email} for ${items.length} items`);
  } catch (error) {
    logger.error(`Error sending notification to user ${userId}:`, error);
  }
}

// API endpoint to get recipe suggestions
exports.getRecipeSuggestions = onCall(async (request) => {
  try {
    const { ingredients } = request.data;
    
    if (!ingredients || !Array.isArray(ingredients) || ingredients.length === 0) {
      throw new Error("Invalid ingredients provided");
    }
    
    // Call Spoonacular API (or your preferred recipe API)
    // Note: In production, use environment variables for API keys
    const apiKey = process.env.SPOONACULAR_API_KEY;
    const ingredientString = ingredients.join(',');
    
    const response = await axios.get(
      `https://api.spoonacular.com/recipes/findByIngredients?ingredients=${encodeURIComponent(ingredientString)}&number=5&ranking=1&apiKey=${apiKey}`
    );
    
    return { recipes: response.data };
  } catch (error) {
    logger.error("Error getting recipe suggestions:", error);
    throw new Error("Failed to get recipe suggestions");
  }
});

// API endpoint for OCR processing (optional server-side implementation)
exports.processOCR = onCall(async (request) => {
  try {
    const { imageUrl } = request.data;
    
    if (!imageUrl) {
      throw new Error("No image URL provided");
    }
    
    // Call Google Cloud Vision API for OCR
    // Note: In production, use environment variables for API keys
    const vision = require('@google-cloud/vision');
    const client = new vision.ImageAnnotatorClient();
    
    const [result] = await client.textDetection(imageUrl);
    const detections = result.textAnnotations;
    
    if (!detections || detections.length === 0) {
      return { text: "", expiryDate: null };
    }
    
    const text = detections[0].description;
    
    // Try to extract expiry date
    const datePattern = /(?:exp|best before|use by|bb)(?:\s*|\s*date\s*:?\s*)(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{2,4})/i;
    const match = text.match(datePattern);
    
    let expiryDate = null;
    if (match && match[1]) {
      try {
        expiryDate = new Date(match[1]).toISOString().split('T')[0];
      } catch (error) {
        logger.warn("Failed to parse date:", error);
      }
    }
    
    return { text, expiryDate };
  } catch (error) {
    logger.error("Error processing OCR:", error);
    throw new Error("Failed to process image");
  }
});
