// utils/sendPush.js

import admin from "../config/firebase.js";

export const sendNotification = async (tokens, title, body) => {
  try {
    console.log("📩 Sending to tokens:", tokens.length);

    if (!tokens || tokens.length === 0) {
      console.log("❌ No tokens");
      return;
    }

    const message = {
      notification: {
        title,
        body,
      },
      tokens,
      webpush: {
        notification: {
          icon: "https://unicornoptions.com/assets/images/chart-nw-logo.png",
        }
      }
    };

    const response = await admin.messaging().sendEachForMulticast(message);

    console.log("✅ Success:", response.successCount);
    console.log("❌ Failed:", response.failureCount);

    response.responses.forEach((res, idx) => {
      if (!res.success) {
        console.log("❌ Error for token:", tokens[idx]);
        console.log(res.error);
      }
    });

  } catch (error) {
    console.error("🔥 Error sending notification:", error);
  }
};