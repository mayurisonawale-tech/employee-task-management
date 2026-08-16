const mongoose= require("mongoose");

const adminLoginSchema= new mongoose.Schema({
    userName: {type: String, required: true},
    password: {type: String, required: true}
},{collection:"admin-login"})

const AdminLogin= mongoose.model("AdminLogin",adminLoginSchema);

module.exports.AdminLogin= AdminLogin


const managerLoginSchema= new mongoose.Schema({
    userName: {type: String, required: true},
    password: {type: String, required: true},
    managerName: {type: String},
   managerTaskIds: [{type: mongoose.Schema.Types.ObjectId, ref:"Task"}],
   employeeTaskIds: [{type: mongoose.Schema.Types.ObjectId, ref:"Task"}]
},{collection:"manager-login"})

const ManagerLogin= mongoose.model("ManagerLogin",managerLoginSchema);

module.exports.ManagerLogin= ManagerLogin


const employeeLoginSchema= new mongoose.Schema({
    userName: {type: String, required: true},
    password: {type: String, required: true},
    employeeName: {type: String},
    taskIds: [{type: mongoose.Schema.Types.ObjectId, ref:"Task"}]
},{collection:"employee-login"})

const EmployeeLogin= mongoose.model("EmployeeLogin", employeeLoginSchema);

module.exports.EmployeeLogin= EmployeeLogin

const employeeSchema= new mongoose.Schema({
    employeeName: {type: String, required: true},
    designation: {type: String, required: true},
    department: {type: String, required: true},
    email: {type: String, required: true, unique: true},
    address: {type: String, required: true},
    managerName: {type: String, required: true}
},{collection:"employees", timestamps:true})

const Employee= mongoose.model("Employee", employeeSchema);

module.exports.Employee= Employee


const taskSchema= new mongoose.Schema({
    employee: {type: mongoose.Schema.Types.ObjectId, ref:"Employee", required: true},
    employeeName: {type: String, required: true},
    managerName: {type: String, required: true},
    designation: {type: String, required: true},
    department: {type: String, required: true},
    taskName: {type: String, required: true},
    frequency: {type: String, required: true},
    dueDate: {type: Date, required: true},
    month: {type: String, required: true},
    seriesId: {type: mongoose.Schema.Types.ObjectId},
   year: {type: Number},
   completedAt: {type: Date}
},{collection:"tasks", timestamps:true})

const Task= mongoose.model("Task", taskSchema);

module.exports.Task= Task