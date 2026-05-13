import mongoose, { Schema } from "mongoose";

const homeSchema = new Schema({
  header: {
    image: {
      type: String,
      required: true,
    },
    heading: {
      type: String,
      required: true,
    },
    subHeading: {
      type: String,
      required: true,
    },
    hindiHeading: {
      type: String,
      required: true,
    },
    hindiSubHeading: {
      type: String,
      required: true,
    },
  },
  featureHeading: {
    type: String,
    required: true
  },
  featureDesc: {
    type: String,
    required: true
  },
  hindiFeatureHeading: {
    type: String,
    required: true
  },
  hindiFeatureDesc: {
    type: String,
    required: true
  },
  accountInfo: {
    heading: {
      type: String,
      required: true
    },
    subHeading: {
      type: String,
      required: true
    },
    hindiHeading: {
      type: String,
      required: true
    },
    hindiSubHeading: {
      type: String,
      required: true
    }
  },
  demoAccount: {
    heading: {
      type: String,
      required: true
    },
    subHeading: {
      type: String,
      required: true
    },
    hindiHeading: {
      type: String,
      required: true
    },
    hindiSubHeading: {
      type: String,
      required: true
    }
  },
  testimonial: [{
    heading: {
      type: String,
      required: true
    },
    subHeading: {
      type: String,
      required: true
    },
    hindiHeading: {
      type: String,
      required: true
    },
    hindiSubHeading: {
      type: String,
      required: true
    },
    img: {
      type: String,
      required: true
    }
  }],
  faq: {
    heading: {
      type: String,
      required: true
    },
    subHeading: {
      type: String,
      required: true
    },
    hindiHeading: {
      type: String,
      required: true
    },
    hindiSubHeading: {
      type: String,
      required: true
    }
  },
  
}, { timestamps: true });

const Home = mongoose.model('home', homeSchema);

export default Home;
