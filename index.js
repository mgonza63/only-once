const express = require("express");
const app = express();
const rateLimit = require("express-rate-limit");

const dotenv = require("dotenv");
dotenv.config();
const mongoose = require("mongoose");
const Message = require("./model/message");

const generateSlug = require("./utils/generateSlug");

const PORT = process.env.PORT;
const MONGO_URI = `mongodb+srv://mgonza63:${process.env.MONGO_PASS}@cluster0.nf9vkkq.mongodb.net/?retryWrites=true&w=majority`;

app.set("view engine", "ejs");
app.use(express.static("public"));

const limiter = rateLimit({
  windowMs: 3 * 60 * 1000, // 3 minutes
  max: 10, // Limit each IP to 10 requests per `window` (here, per 3 minutes)
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

const accessLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    text: "Too many requests. Please try again later.",
  },
});

app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: "10kb" }));

mongoose.connect(MONGO_URI);

function getMessageQuery(id) {
  if (/^[a-f0-9]{24}$/i.test(id)) {
    return { _id: id };
  }

  return { slug: id.toLowerCase() };
}

// generate a new slug up to five times, but only retries if the error is a duplicate slug
async function createMessage(text) {
  const maxAttempts = 5;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await Message.create({
        text,
        slug: generateSlug(),
      });
    } catch (error) {
      if (error.code !== 11000 || !error.keyPattern?.slug) {
        throw error;
      }
    }
  }

  throw new Error("Unable to generate a unique slug");
}
app.get("/", (req, res) => {
  res.render("home");
});

app.post("/", limiter, async (req, res) => {
  try {
    const message = await createMessage(req.body.text);

    res.status(200).json(message.slug); 
  } catch (error) {
    console.error("Failed to create message:", error.code);
    res.status(500).json({ error: "Failed to create message" });
  }
});

app.get("/:id", accessLimiter, async (req, res) => {
  try {
    const message = await Message.findOne(
      getMessageQuery(req.params.id),
    );
    if (message !== null) {
      res.render("message");
    } else {
      res.redirect("/");
    }
  } catch (error) {
    console.error(error, "Message lookup failed");
    res.redirect("/");
  }
});

app.get("/message/:id", async (req, res) => {
  try {
    const message = await Message.findOneAndDelete(
      getMessageQuery(req.params.id),
    );
    if (message) {
      res.status(200).json(message);
    } else {
      res.status(400).json({ text: "The message has been deleted" });
    }
  } catch (error) {
    console.error("Message retrieval failed");
    res.redirect("/");
  }
});
app.listen(PORT, () => {
  console.log(`app listening in http://localhost:${PORT}`);
});
