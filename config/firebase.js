import admin from "firebase-admin";

const {
  FIREBASE_PROJECT_ID,
  FIREBASE_CLIENT_EMAIL,
  FIREBASE_PRIVATE_KEY
} = process.env;



const serviceAccount = {
  projectId: "trading-e4712",
  clientEmail: "firebase-adminsdk-fbsvc@trading-e4712.iam.gserviceaccount.com",
  privateKey: "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQDEVrT4sCRB0rYG\n0y4crglB61GHQb6KrPPlqENacCG51FmgqUOSnIWrcOOIaar4vnmHkxLt4B83GstX\n3UMXLCbUxtZ/b+XLFocSZLjrtwzw7jipt9TdY/Sivgn2H44vgSH2AsCgTESZsvnu\n/7F/nAppNQarTCg12u5pJp4yLQFfZCuRFW6FOXsZUuXQcY6HfkP8O6wNrRnCCYSW\noGOAIWFb2Hph21Ksp0LiOOgOfVPuaa6rfrwihKyRtQBeBisgd4HGD7Xgu2RZNu3Y\nZ0v3lI+267/S85K/NmFFxPMcBhIfMATYt9MhV2f7hJE8yOOFO4EuVSPNtUvBtDQY\nYthVfcN3AgMBAAECggEALA3Mg3R6Xi6aW0OtOBAw0ZKsc23kBBe0jhZILpW0a47j\nIXJ5T/9A2uv0kdor265ZdHsipy8/scyYTbm+4QcuG1YWMPf5lq0SV6Uz/OfQxoqd\nOi+eWqKf9JgxggEolS4jYaDSeeVDCz2maOMEf76Sc3LLcUogR509G2jn3BhPE4jw\nm1hNiVeXVkebCOo67Ya8SgCKLPeEZIoLsNcRV/JzSkrSGo45d1u8rpuXrKwa6gqm\niv55psUcH07nIQtkDLzz7iHMTYeuvAjBTFP+l/RepaWaokT0VPCS264JAxOmC9t4\n+STZ7Sda4xINSbEts0k0SXm587jjxPDg7NU2axlb8QKBgQDtaW4EZC2ISN2Hv2hQ\nhthH192g07RFRUdFwpWtAYfXzOMAc6Ls01YqwkBYq3Jz5HdtzSETNRci1zLJ1iT9\nphbPubCHCUmJTA0Qm7BHf0pwkXMBJv/71D6tZ+sybwuNWp+yqgLB946+CfMjbQES\np4vMCzF8Qh96FtdxsPZmYOPWiQKBgQDTtgbV6idbHTdIBIOuyFYC0HVwQn2IbR4p\nQq43JakYzfXVwbeSDsbC4lsFT6cTiEGpzJLQ3ApX2CfjJHKPFps/deSLzNfH8PPN\np5V9L2GPqSY4luTMfMCooiOxuCk+CyGIZqDRsJPBzdQQhWIxROf/mfA4gKe0+vM4\nKe62b+5J/wKBgBAxXrWh95ESFzoJDh5f9CSCTrWHewY2gXP6n6bbMd7ANMN1H6mz\niG8GLMlfeED7VkIA+b6LonZX4zjtCDzctTWZ3rZ3JbLdow587/sQbY1b/lIXzOHq\nShQdwGcCN/F+OuI+wk1kizHfD9xctPQGxXw3TzrAb9Et+afhgAzfkuqxAoGAMXu8\nQUeHh15ey3ByrumYYPQEXwbLfJW0lQRG4BDnYyrQqPOsSnE1t9tcVvN1I7WXU27D\nahnkOQAG4qpkNFmeU8jkcGCiltMUyR7AbBAlB4ULr/Jk6/7EsSWknidjTGMhpVYH\nhLt27beEN5BVkRp/91gts6cui7iUHK6AYxfqZFUCgYEA4Op1EosbtD7bguJVQIeo\nFJu8S1SaIDKKcVimlf3SIgzaopRLpqubuPJBrWzHR6pihgr51Q9fmACo76J1z+Iy\nOM8yXgWbS9o4P1eVanJtXjM463Smi7uGcFF+AEbhjUU5N+LaJmnUnNhId0W/JSmn\n4LCpJGZ2i7YUyg3CKref2r4=\n-----END PRIVATE KEY-----\n"
    .replace(/\\n/g, "\n")
    .replace(/"/g, "")
};

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

export default admin;
