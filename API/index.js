const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
app.use(cors());
app.use(express.json());

const CONNECTION_STRING = "mongodb://127.0.0.1:27017";
const DATABASE_NAME = "MyDb";
let database;

// Connect to MongoDB
MongoClient.connect(CONNECTION_STRING, { useNewUrlParser: true, useUnifiedTopology: true }, (error, client) => {
    if (error) {
        console.error("MongoDB Connection Failed:", error);
    } else {
        database = client.db(DATABASE_NAME);
        console.log("Connected to MongoDB Database!");
    }
});

// GET: Read all books
app.get('/api/books', (req, res) => {
    database.collection("books").find({}).toArray((error, result) => {
        if(error) return res.status(500).send(error);
        res.send(result);
    });
});

// POST: Add a new book (Includes 2 new fields: description & price)
app.post('/api/books', multer().none(), (req, res) => {
    const newBook = {
        title: req.body.title,
        author: req.body.author,
        description: req.body.description,
        price: req.body.price
    };
    database.collection("books").insertOne(newBook, (error, result) => {
        if(error) return res.status(500).send(error);
        res.json("Added Successfully");
    });
});

// DELETE: Remove a book
app.delete('/api/books/:id', (req, res) => {
    database.collection("books").deleteOne(
        { _id: new ObjectId(req.params.id) }, 
        (error, result) => {
            if(error) return res.status(500).send(error);
            res.json("Deleted Successfully");
        }
    );
});

// PUT: Edit method
app.put('/api/books/:id', multer().none(), (req, res) => {
    const updatedBook = {
        title: req.body.title,
        author: req.body.author,
        description: req.body.description,
        price: req.body.price
    };
    database.collection("books").updateOne(
        { _id: new ObjectId(req.params.id) },
        { $set: updatedBook },
        (error, result) => {
            if(error) return res.status(500).send(error);
            res.json("Updated Successfully");
        }
    );
});

// Start the server
app.listen(3000, () => {
    console.log("Backend API Server running on port 3000");
});