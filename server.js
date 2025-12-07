const HTTP_PORT = process.env.PORT || 8080;

const express = require("express");
const app = express();
app.set("view engine", "ejs");      
app.use(express.urlencoded({ extended: true }));

const session = require('express-session')
app.use(session({
   secret: "the quick brown fox jumped over the lazy dog 1234567890",  
   resave: false,
   saveUninitialized: true
}))

require("dotenv").config()   
const mongoose = require('mongoose')

app.use(express.static("public"));  

const carSchema = new mongoose.Schema({
    model: String,
    imageUrl: String,
    returnDate: String,
    rentedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" }
})

const Car = new mongoose.model("cars", carSchema)

const userSchema = new mongoose.Schema({
    email: String,
    password: String
})

const User = new mongoose.model("users", userSchema)


app.get("/", async (req, res) => {  
    if (req.session.userInfo !== undefined) {
        return res.redirect("/cars")
    }
    return res.render("login.ejs")
})

app.post("/login", async (req, res)=>{
    try {
        const existingUser = await User.findOne({ email: req.body.email })
        
        if (existingUser === null) {
            const newUser = await User.create({
                email: req.body.email,
                password: req.body.password
            })
            
            req.session.userInfo = {
                _id: newUser._id,
                email: newUser.email
            }
            
            return res.redirect("/cars")
        } else {
            if (existingUser.password === req.body.password) {
                req.session.userInfo = {
                    _id: existingUser._id,
                    email: existingUser.email
                }
                return res.redirect("/cars")
            } else {
                return res.redirect("/")
            }
        }
    } catch (err) {
        console.log(err)
        return res.redirect("/")
    }
})

app.get("/logout", async (req,res) => {
    req.session.destroy()
    return res.redirect("/")
})

app.get("/cars", async (req, res) => { 
    if (req.session.userInfo === undefined) {
        return res.redirect("/")
    } 
    try {
        const cars = await Car.find().populate("rentedBy")
        
        return res.render("cars.ejs", { 
            cars: cars,
            currentUser: req.session.userInfo 
        })
    } catch (err) {
        console.log(err)
        return res.redirect("/")
    }
})

app.get("/book", async (req,res)=>{
    if (req.session.userInfo === undefined) {
        return res.redirect("/")
    }
    try {
        const carId = req.query.carId
        const car = await Car.findById(carId)
        
        return res.render("bookingForm.ejs", { 
            car: car 
        })
    } catch (err) {
        console.log(err)
        return res.redirect("/cars")
    }
})

app.post("/book", async (req,res)=>{
    if (req.session.userInfo === undefined) {
        return res.redirect("/")
    }
    try {
        await Car.findByIdAndUpdate(req.body.carId, {
            rentedBy: req.session.userInfo._id,
            returnDate: req.body.returnDate
        })
        
        return res.redirect("/cars")
    } catch (err) {
        console.log(err)
        return res.redirect("/cars")
    }
})


async function prepopulateDatabase() {
    const carCount = await Car.countDocuments()
    if (carCount === 0) {
        await Car.insertMany([
            { model: "Tesla Model Y", imageUrl: "https://hips.hearstapps.com/hmg-prod/images/2025-tesla-model-s-1-672d42e172407.jpg?crop=0.465xw:0.466xh;0.285xw,0.361xh&resize=2048:*", returnDate: "", rentedBy: null },
            { model: "Honda Civic", imageUrl: "https://media.ed.edmunds-media.com/honda/civic/2026/oem/2026_honda_civic_sedan_si_fq_oem_1_1600.jpg", returnDate: "", rentedBy: null },
            { model: "Toyota Camry", imageUrl: "https://hips.hearstapps.com/hmg-prod/images/2025-toyota-camry-xse-awd-123-66993cc94cc40.jpg?crop=0.676xw:0.506xh;0.101xw,0.399xh&resize=1200:*", returnDate: "", rentedBy: null },
            { model: "Ford Mustang", imageUrl: "https://media.ed.edmunds-media.com/ford/mustang/2026/oem/2026_ford_mustang_coupe_dark-horse_fq_oem_1_1600.jpg", returnDate: "", rentedBy: null },
            { model: "BMW 3 Series", imageUrl: "https://hips.hearstapps.com/hmg-prod/images/2025-bmw-3-series-109-66562dcbe3d2b.jpg?crop=0.792xw:0.668xh;0.0689xw,0.192xh&resize=1200:*", returnDate: "", rentedBy: null }
        ])
        console.log("Cars populated")
    } else {
        console.log("Cars already exist, skipping")
    }
}

async function startServer() {
    try {    
        await mongoose.connect(process.env.MONGO_CONNECTION_STRING)
        console.log("SUCCESS connecting to MONGO database")
        
        await prepopulateDatabase()
        
        console.log("STARTING Express web server")        
        
        app.listen(HTTP_PORT, () => {     
            console.log(`server listening on: http://localhost:${HTTP_PORT}`) 
        })    
    }   
    catch (err) {        
        console.log("ERROR: connecting to MONGO database")        
        console.log(err)
        console.log("Please resolve these errors and try again.")
    }
}
startServer()