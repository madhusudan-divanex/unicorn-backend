import mongoose, { Schema } from "mongoose";

const userSchema = new Schema({
  phone: {
    type: String,
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/.+\@.+\..+/, "Please fill a valid email address"],
  },
  password: {
    type: String,
    required: [true, "Password is required"],
    minlength: [6, "Password must be at least 6 characters"],
  },
  country: {
    type: String,
  },
  currency: {
    type: String,
    default: "usd"
  },
  lastName: {
    type: String,
  },
  nickName: {
    type: String,
  },
  photo: {
    type: String,
  },
  aadhar: {
    type: String,
  },
  address: {
    type: String,
  },
  dob: {
    type: Date,
    validate: {
      validator: function (value) {
        return value <= new Date();
      },
      message: "Date of birth cannot be in the future",
    },
  },
  demoAmount: {
    type: Number,
    default: 0,
    min: [0, "Bonus coin cannot be negative"],
  },
  liveAmount: {
    type: Number,
    default: 0,
    min: [0, "Amount cannot be negative"],
  },

  status: {
    type: String,
    required: true,
    enum: ['active', 'suspend', 'deactivate'],
    default: 'active',
  },
  isKycVerify: {
    type: Boolean,
    default: false
  },
  levelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'level',
  },
  googleId: {
    type: String,
  },
  facebookId: {
    type: String,
  },
  referedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user'
  },
  commissionAmount:{
    type:Number
  },customId:String,
  fcmToken:String


}, { timestamps: true });
userSchema.pre("save", async function (next) {
  if (this.customId) return next();

  try {
    while (true) {
      const id = Math.floor(100000 + Math.random() * 900000).toString();
      const exists = await this.constructor.findOne({ customId: id });
      if (!exists) {
        this.customId = id;
        break;
      }
    }
    next();
  } catch (err) {
    next(err);
  }
});
const User = mongoose.model('user', userSchema);
export default User;
