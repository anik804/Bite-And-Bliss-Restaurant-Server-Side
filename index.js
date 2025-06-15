const express = require("express");
const cors = require("cors");
const app = express();
const port = process.env.PORT || 3000;

// implementing jwt token
const jwt = require("jsonwebtoken");
const cookieParser = require('cookie-parser');

require("dotenv").config();

// middleware
app.use(cors({
  origin: ['http://localhost:5173'],//for jwt er jonno
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

const logger = (req,res,next) =>{
  console.log('inside the logger middleware');
  next();
}
// verify token
const verifyToken = (req, res, next) =>{

  const token = req?.cookies?.token;
  
  console.log('cookie in the middleware',token);

  if(!token){
    return res.status(401).send({message: "Unauthorized Access"})
  }
  // jodi token thake akhon ashbe verify
  jwt.verify(token,process.env.JWT_ACCESS_SECRET,(err , decoded) =>{
    if(err){
      return res.status(401).send({message: "Unauthorized Access"})
    }
    req.decoded = decoded;
    console.log(decoded);
    // verify howar por e next er dikhe jbo ami
    next();
  })
}

// mongoDb connection
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.rskxabk.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();

    // collection declare
    const menuCollection = client
      .db("Bite-And-Bliss-Restaurant")
      .collection("Restaurant-Menu");
    const FoodPurchase = client
      .db("Bite-And-Bliss-Restaurant")
      .collection("Purchase-Information");

    // for my gallery section
    const environmentCollection = client
      .db("Bite-And-Bliss-Restaurant")
      .collection("Gallery-Environment-Picture");
    const foodCollection = client
      .db("Bite-And-Bliss-Restaurant")
      .collection("Gallery-Food-Pictures");
    const seafoodCollection = client
      .db("Bite-And-Bliss-Restaurant")
      .collection("Gallery-Seafood-Pictures");
    const drinksCollection = client
      .db("Bite-And-Bliss-Restaurant")
      .collection("Gallery-Drinks-Pictures");

    // JWT API
    app.post('/jwt',async(req,res) =>{
      const userData =req.body;
      const token = jwt.sign(userData,process.env.JWT_ACCESS_SECRET,{ expiresIn: '1h'});

      // set the tokens in the cookies
      res.cookie('token',token,{
        httpOnly: true,
        secure: false,

      })



      res.send({success: true});


    });




    //-------------------------api hit set------------------------------//
    // menu collection
    app.get("/menu", async (req, res) => {
      const email = req.query.email;
      const query = {};
      if (email) {
        query.ownerEmail = email;
      }
      const cursor = menuCollection.find(query);
      const result = await cursor.toArray();
      res.send(result);
    });
    // specific food e details er kaj ..food id diye
    app.get("/menu/:id", async (req, res) => {
      const id = parseInt(req.params.id, 10); // convert string to integer
      if (isNaN(id)) {
        return res
          .status(400)
          .send({ error: "Invalid ID format. Must be an integer." });
      }

      const query = { _id: id }; // use integer directly
      const result = await menuCollection.findOne(query);
      res.send(result);
    });
    ///////////////////////////////////////////
    // app.post("/menu", async (req, res) => {
    //   const newFood = req.body;

    //   // Get the max existing _id (integer)
    //   const latestDoc = await menuCollection
    //     .find()
    //     .sort({ _id: -1 })
    //     .limit(1)
    //     .toArray();
    //   const nextId = latestDoc.length ? latestDoc[0]._id + 1 : 1;

    //   // Manually assign _id
    //   newFood._id = nextId;

    //   const result = await menuCollection.insertOne(newFood);
    //   res.send(result);
    // });
    // with jwt
    app.post("/menu", verifyToken, async (req, res) => {
  const newFood = req.body;

  // Check if the ownerEmail in request matches the decoded email from token
  if (newFood.ownerEmail !== req.decoded.email) {
    return res.status(403).send({ message: "Forbidden: Invalid owner email" });
  }

  // Generate next _id
  const latestDoc = await menuCollection.find().sort({ _id: -1 }).limit(1).toArray();
  const nextId = latestDoc.length ? latestDoc[0]._id + 1 : 1;

  newFood._id = nextId;

  const result = await menuCollection.insertOne(newFood);
  res.send(result);
});


    // ///////////////////////////////////////
    // environment collection
    app.get("/environment", async (req, res) => {
      const cursor = environmentCollection.find();
      const result = await cursor.toArray();
      res.send(result);
    });
    // food collection
    app.get("/food", async (req, res) => {
      const cursor = foodCollection.find();
      const result = await cursor.toArray();
      res.send(result);
    });
    // seafood collection
    app.get("/seafood", async (req, res) => {
      const cursor = seafoodCollection.find();
      const result = await cursor.toArray();
      res.send(result);
    });
    // drinks collection
    app.get("/drinks", async (req, res) => {
      const cursor = drinksCollection.find();
      const result = await cursor.toArray();
      res.send(result);
    });

    // purchase collection related
    app.get("/purchase",logger,verifyToken, async (req, res) => {
      const email = req.query.email;

      // jwt related console krsi
      // console.log('purchase cookies',req.cookies);
      if( email !== req.decoded.email){
        return res.status(403).send({ message: "Forbidden Access" });
      }


      const query = {
        buyerEmail: email,
      };
      const result = await FoodPurchase.find(query).toArray();
      res.send(result);
    });

/////////////////////////////////////////////////////////////////////////////////////
app.post("/purchase", async (req, res) => {
  const info = req.body;
  const { foodId, buyerEmail, quantity } = info;

  try {
    const foodIdInt = parseInt(foodId);

    // Step 1: Check if food exists
    const food = await menuCollection.findOne({ _id: foodIdInt });
    if (!food) {
      return res.status(404).send({ success: false, message: "Food not found" });
    }

    // Step 2: Prevent self-purchase
    if (food.ownerEmail === buyerEmail) {
      return res.status(403).send({
        success: false,
        message: "You cannot purchase your own food item.",
      });
    }

    // Step 3: Check available quantity
    const qtyToBuy = parseInt(quantity) || 1;
    if (food.quantity < qtyToBuy) {
      return res.status(400).send({
        success: false,
        message: "Not enough quantity available to complete purchase.",
      });
    }

    // Step 4: Insert purchase info with new _id
    const latest = await FoodPurchase.find().sort({ _id: -1 }).limit(1).toArray();
    const nextId = latest.length ? latest[0]._id + 1 : 1;
    info._id = nextId;

    await FoodPurchase.insertOne(info);

    // Step 5: Decrease quantity in menu collection
    await menuCollection.updateOne(
      { _id: foodIdInt },
      { $inc: { quantity: -qtyToBuy } }
    );

    res.send({ success: true, message: "Purchase completed successfully." });
  } catch (err) {
    console.error(err);
    res.status(500).send({
      success: false,
      message: "Something went wrong while processing the purchase.",
    });
  }
});


//////////////////////////////////////////////////////////////////////////////////////////////////

    // delete er kaj
    app.delete("/purchase/:id", async (req, res) => {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        return res.status(400).send({ message: "Invalid ID format" });
      }

      const result = await FoodPurchase.deleteOne({ _id: id });
      res.send(result);
    });
    // patch
    // Restore food quantity when order is canceled
app.patch("/foods/:id/restore", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { quantity } = req.body;

  if (isNaN(id) || isNaN(quantity)) {
    return res.status(400).send({ message: "Invalid ID or quantity" });
  }

  try {
    const result = await menuCollection.updateOne(
      { _id: id },
      { $inc: { quantity: parseInt(quantity) } }
    );

    res.send(result);
  } catch (error) {
    console.error("Error restoring quantity:", error);
    res.status(500).send({ message: "Failed to restore quantity" });
  }
});

/////////////////////////////////////////////////////////////////
    // purchase count related api
    // Top 6 Most Purchased Foods
app.get("/top-purchased", async (req, res) => {
  try {
    const topFoods = await FoodPurchase.aggregate([
      {
        $group: {
          _id: "$foodId", // group by foodId
          totalQuantity: { $sum: { $toInt: "$quantity" } },
        },
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 6 },
      {
        $lookup: {
          from: "Restaurant-Menu", // match with your menu collection
          localField: "_id",
          foreignField: "_id",
          as: "foodDetails",
        },
      },
      { $unwind: "$foodDetails" },
      {
        $project: {
          _id: 1,
          totalQuantity: 1,
          name: "$foodDetails.name",
          photo: "$foodDetails.photo",
          price_bdt: "$foodDetails.price_bdt",
        },
      },
    ]).toArray();

    res.send(topFoods);
  } catch (error) {
    console.error(error);
    res.status(500).send({ error: "Failed to fetch top purchased foods." });
  }
});

// Get total purchase count for a specific food
app.get("/purchase-count/:id", async (req, res) => {
  const foodId = parseInt(req.params.id, 10);
  if (isNaN(foodId)) {
    return res.status(400).send({ message: "Invalid food ID" });
  }

  try {
    const total = await FoodPurchase.aggregate([
      { $match: { foodId } },
      {
        $group: {
          _id: null,
          totalQuantity: { $sum: { $toInt: "$quantity" } },
        },
      },
    ]).toArray();

    const count = total.length > 0 ? total[0].totalQuantity : 0;
    res.send({ count });
  } catch (error) {
    console.error("Error fetching purchase count:", error);
    res.status(500).send({ message: "Failed to fetch purchase count." });
  }
});
// //////////////////update related
// Update an existing food item
app.put("/menu/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const updatedFood = req.body;

  if (isNaN(id)) {
    return res.status(400).send({ message: "Invalid ID format" });
  }

  try {
    const result = await menuCollection.updateOne(
      { _id: id },
      { $set: updatedFood }
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({ message: "Food not found" });
    }

    res.send({ success: true, message: "Food updated successfully" });
  } catch (error) {
    console.error("Error updating food:", error);
    res.status(500).send({ message: "Failed to update food" });
  }
});




//////////////////////////////////////////////////////
    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Restaurant Server is on");
});

app.listen(port, () => {
  console.log(`Restaurant Server is running on port ${port}`);
});
