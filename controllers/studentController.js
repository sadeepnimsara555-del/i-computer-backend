import Student from "../models/student.js";

export function getStudent(req,res){
    //use to find the data from the database and then it past all details of database on the collection and pass it as students 
    Student.find().then((students)=>{
        res.json(students);
    }).catch((err)=>{
        res.json({
            message:"Error occured while getting the data from database",
            error:err
        })
    })
}

export function createStudent(req,res){

    if(req.user ==null){
        res.status(401).json({message : "Unauthorized"});
        return;
    }
    if(req.user.isAdmin==false){
        res.status(403).json({message : "Only admin can create student"});
        return;
    }
    //use to create the object from syduent model and then save it in database also by usinf req.body use to pass the body data to the datbase if not cannot see the data entered in the database
    const newStudent = new Student(req.body);
    newStudent.save().then(()=>{
        res.json({
            message:`student ${newStudent.name} registered successfully`
        })
    }).catch((err)=>{
        res.json({
            message:"Error occured while saving the data in database",
            error:err
        })
    })
}

