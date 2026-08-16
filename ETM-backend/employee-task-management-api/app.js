const express = require('express');
const mongoose = require("mongoose");
const  AdminLogin= require("./models").AdminLogin;
const  ManagerLogin= require("./models").ManagerLogin;
const  EmployeeLogin= require("./models").EmployeeLogin;
const  Employee= require("./models").Employee;
const  Task= require("./models").Task;


require("dotenv").config();

const server = express(); 

server.use(express.json()); 

server.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    next();
})

server.post('/admin/login', (req,res,next)=>{
    const userName= req.body?.userName,
     password= req.body?.password;

    if(!userName || !password){
        return res.status(400).json({message:'userName and password are required'})
    }
    console.log('Login attempt:', { userName,password })

    AdminLogin.findOne({userName:userName, password:password}).then((user)=>{
        if(user) {
            res.status(200).json({message:'login successful'})
        }else {
            res.status(401).json({message:'Invalid username or password'})
        }
    }).catch((err)=>{
        console.error("Erro during login",err);
        res.status(500).json({message:'Internal server error'})
    })
})

server.post('/manager/login', (req,res,next)=>{
    const userName= req.body?.userName,
     password= req.body?.password;

    if(!userName || !password){
        return res.status(400).json({message:'userName and password are required'})
    }
    console.log('Login attempt:', { userName,password })

   ManagerLogin.findOne({userName:userName, password:password}).then((user)=>{
        if(user) {
           res.status(200).json({
                message:'login successful',
                manager: {
                    _id: user._id,
                    userName: user.userName,
                    managerName: user.managerName ?? null,
                    managerTaskIds: user.managerTaskIds ?? [],
                    employeeTaskIds: user.employeeTaskIds ?? []
                }
            })
        }else {
            res.status(401).json({message:'Invalid username or password'})
        }
    }).catch((err)=>{
        console.error("Erro during login",err);
        res.status(500).json({message:'Internal server error'})
    })
})

server.post('/employee/login', (req,res,next)=>{
    const userName= req.body?.userName,
     password= req.body?.password;

    if(!userName || !password){
        return res.status(400).json({message:'userName and password are required'})
    }
    console.log('Login attempt:', { userName,password })

    EmployeeLogin.findOne({userName:userName, password:password}).then((user)=>{
        if(user) {
           res.status(200).json({
                message:'login successful',
                employee: {
                    _id: user._id,
                    userName: user.userName,
                    employeeName: user.employeeName ?? null,
                    taskIds: user.taskIds ?? []
                }
            })
        }else {
            res.status(401).json({message:'Invalid username or password'})
        }
    }).catch((err)=>{
        console.error("Erro during login",err);
        res.status(500).json({message:'Internal server error'})
    })
})

server.post('/admin/employee/register', (req,res,next)=>{
    const { employeeName, designation, department, email, address, managerName } = req.body || {};

    if(!employeeName || !designation || !department || !email || !address || !managerName){
        return res.status(400).json({message:'employeeName, designation, department, email, address and managerName are required'})
    }

    Employee.findOne({email:email}).then((existingEmployee)=>{
        if(existingEmployee){
            return res.status(409).json({message:'Employee with this email already exists'})
        }

        const employee= new Employee({employeeName, designation, department, email, address, managerName});
        return employee.save().then((savedEmployee)=>{
            res.status(201).json({message:'Employee registered successfully', employee: savedEmployee})
        })
    }).catch((err)=>{
        console.error("Error during employee registration",err);
        res.status(500).json({message:'Internal server error'})
    })
})

function findEmployeeByIdOrName(employeeIdOrName){
    if(mongoose.Types.ObjectId.isValid(employeeIdOrName)){
        return Employee.findById(employeeIdOrName).then((employee)=>{
            if(employee) return employee;
            return Employee.findOne({employeeName: new RegExp(`^${employeeIdOrName}$`,'i')})
        })
    }
    return Employee.findOne({employeeName: new RegExp(`^${employeeIdOrName}$`,'i')})
}

async function addTaskIdToManagerLogin(managerName, taskId, arrayName){
    if(!managerName){
        return null;
    }

    const managerLogin= await ManagerLogin.findOne({managerName: new RegExp(`^${managerName}$`,'i')});

    if(!managerLogin){
        return null;
    }

    const alreadyStored= managerLogin[arrayName].find((storedTaskId)=> storedTaskId.toString() === taskId.toString());

    if(!alreadyStored){
        managerLogin[arrayName].push(taskId);
        await managerLogin.save();
    }

    return managerLogin;
}

async function removeTaskIdFromManagerLogin(managerName, taskId, arrayName){
    if(!managerName){
        return null;
    }

    const managerLogin= await ManagerLogin.findOne({managerName: new RegExp(`^${managerName}$`,'i')});

    if(!managerLogin){
        return null;
    }

    const taskIdIndex= managerLogin[arrayName].findIndex((storedTaskId)=> storedTaskId.toString() === taskId.toString());

    if(taskIdIndex !== -1){
        managerLogin[arrayName].splice(taskIdIndex, 1);
        await managerLogin.save();
    }

    return managerLogin;
}

async function linkTaskToManagerLogins(task){
    await addTaskIdToManagerLogin(task.managerName, task._id, 'employeeTaskIds');
    await addTaskIdToManagerLogin(task.employeeName, task._id, 'managerTaskIds');
}

async function unlinkTaskFromManagerLogins(previousManagerName, previousEmployeeName, taskId){
    await removeTaskIdFromManagerLogin(previousManagerName, taskId, 'employeeTaskIds');
    await removeTaskIdFromManagerLogin(previousEmployeeName, taskId, 'managerTaskIds');
}

async function addTaskIdToEmployeeLogin(employeeName, taskId){
    if(!employeeName){
        return null;
    }

    const employeeLogin= await EmployeeLogin.findOne({employeeName: new RegExp(`^${employeeName}$`,'i')});

    if(!employeeLogin){
        return null;
    }

    const alreadyStored= employeeLogin.taskIds.find((storedTaskId)=> storedTaskId.toString() === taskId.toString());

    if(!alreadyStored){
        employeeLogin.taskIds.push(taskId);
        await employeeLogin.save();
    }

    return employeeLogin;
}

async function removeTaskIdFromEmployeeLogin(employeeName, taskId){
    if(!employeeName){
        return null;
    }

    const employeeLogin= await EmployeeLogin.findOne({employeeName: new RegExp(`^${employeeName}$`,'i')});

    if(!employeeLogin){
        return null;
    }

    const taskIdIndex= employeeLogin.taskIds.findIndex((storedTaskId)=> storedTaskId.toString() === taskId.toString());

    if(taskIdIndex !== -1){
        employeeLogin.taskIds.splice(taskIdIndex, 1);
        await employeeLogin.save();
    }

    return employeeLogin;
}

const MONTH_NAMES= ['January','February','March','April','May','June','July','August','September','October','November','December'];

function parseDueDate(dueDate){
    if(typeof dueDate === 'string'){
        const dateOnly= dueDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if(dateOnly){
            return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
        }
    }

    const parsedDate= new Date(dueDate);
    if(isNaN(parsedDate.getTime())){
        return null;
    }
    return new Date(parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate());
}

function addMonthsKeepingDayOfMonth(originalDueDate, monthsToAdd){
    const firstDayOfTargetMonth= new Date(originalDueDate.getFullYear(), originalDueDate.getMonth() + monthsToAdd, 1);
    const targetYear= firstDayOfTargetMonth.getFullYear();
    const targetMonth= firstDayOfTargetMonth.getMonth();

    const lastDayOfTargetMonth= new Date(targetYear, targetMonth + 1, 0).getDate();

    const dayOfMonth= Math.min(originalDueDate.getDate(), lastDayOfTargetMonth);

    return new Date(targetYear, targetMonth, dayOfMonth);
}

function moveOffWeekend(dueDate){
    const dayOfWeek= dueDate.getDay();

    if(dayOfWeek !== 0 && dayOfWeek !== 6){
        return dueDate;
    }

    const daysForwardToMonday= dayOfWeek === 6 ? 2 : 1;
    const followingMonday= new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate() + daysForwardToMonday);

    if(followingMonday.getMonth() === dueDate.getMonth()){
        return followingMonday;
    }

    const daysBackToFriday= dayOfWeek === 6 ? 1 : 2;
    return new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate() - daysBackToFriday);
}

function buildOccurrenceDueDate(firstDueDate, occurrenceNumber){
    const sameDayNextMonths= addMonthsKeepingDayOfMonth(firstDueDate, occurrenceNumber - 1);
    return moveOffWeekend(sameDayNextMonths);
}

server.post('/admin/task/add', (req,res,next)=>{
    const { employeeIdOrName, managerName, designation, department, taskName, frequency, dueDate, month, repeatCount } = req.body || {};

    if(!employeeIdOrName || !managerName || !designation || !department || !taskName || !frequency || !dueDate || !month){
        return res.status(400).json({message:'employeeIdOrName, managerName, designation, department, taskName, frequency, dueDate and month are required'})
    }

    const occurrenceCount= (repeatCount === undefined || repeatCount === null) ? 6 : Number(repeatCount);

    if(!Number.isInteger(occurrenceCount) || occurrenceCount < 1 || occurrenceCount > 24){
        return res.status(400).json({message:'repeatCount must be a whole number between 1 and 24'})
    }

    const firstDueDate= parseDueDate(dueDate);

    if(!firstDueDate){
        return res.status(400).json({message:'dueDate is not a valid date'})
    }

    findEmployeeByIdOrName(employeeIdOrName).then((employee)=>{
        if(!employee){
            return res.status(404).json({message:'Employee not found'})
        }

        const seriesId= new mongoose.Types.ObjectId();

        const tasksToCreate= [];

        for(let occurrenceNumber= 1; occurrenceNumber <= occurrenceCount; occurrenceNumber++){
            const occurrenceDueDate= buildOccurrenceDueDate(firstDueDate, occurrenceNumber);

            tasksToCreate.push(new Task({
                employee: employee._id,
                employeeName: employee.employeeName,
                managerName,
                designation,
                department,
                taskName,
                frequency,
                dueDate: occurrenceDueDate,
                month: MONTH_NAMES[occurrenceDueDate.getMonth()],
                year: occurrenceDueDate.getFullYear(),
                seriesId
            }));
        }

        const savedTasks= [];

        const saveTasksOneByOne= tasksToCreate.reduce((previousSave, taskToCreate)=>{
            return previousSave.then(()=>{
                return taskToCreate.save().then((savedTask)=>{
                    savedTasks.push(savedTask);
                    return linkTaskToManagerLogins(savedTask).then(()=>{
                        return addTaskIdToEmployeeLogin(savedTask.employeeName, savedTask._id);
                    });
                })
            })
        }, Promise.resolve());

        return saveTasksOneByOne.then(()=>{
            res.status(201).json({
                message: savedTasks.length === 1 ? 'Task added successfully' : `Task series of ${savedTasks.length} months added successfully`,
                tasks: savedTasks,
                taskCount: savedTasks.length
            })
        })
    }).catch((err)=>{
        console.error("Error while adding task",err);
        res.status(500).json({message:'Internal server error'})
    })
})

function wholeDaysBetween(fromDate, toDate){
    const millisecondsInOneDay= 24 * 60 * 60 * 1000;
    return Math.floor((new Date(toDate).getTime() - new Date(fromDate).getTime()) / millisecondsInOneDay);
}

function compareByDay(firstDate, secondDate){
    const first= new Date(firstDate);
    const second= new Date(secondDate);

    const firstDay= new Date(first.getFullYear(), first.getMonth(), first.getDate()).getTime();
    const secondDay= new Date(second.getFullYear(), second.getMonth(), second.getDate()).getTime();

    if(firstDay < secondDay) return -1;
    if(firstDay > secondDay) return 1;
    return 0;
}

const TASK_RESULTS= {
    beforeTime: { duration: 'Before Time', efficiency: 'green'  },
    onTime:     { duration: 'On Time',     efficiency: 'orange' },
    afterTime:  { duration: 'After Time',  efficiency: 'red'    }
};

function toEmployeeTaskListItem(task){
    const completedAt= task.completedAt;
    const isCompleted= Boolean(completedAt);

    const dayComparison= isCompleted ? compareByDay(completedAt, task.dueDate) : null;

    let taskResult= null;
    if(isCompleted){
        if(dayComparison < 0){
            taskResult= TASK_RESULTS.beforeTime;
        }else if(dayComparison === 0){
            taskResult= TASK_RESULTS.onTime;
        }else{
            taskResult= TASK_RESULTS.afterTime;
        }
    }

    return {
        taskId: task._id,
        employeeName: task.employeeName,
        designation: task.designation,
        department: task.department,
        managerName: task.managerName,
        taskName: task.taskName,
        frequency: task.frequency,
        dueDate: task.dueDate,
        completed: isCompleted ? 'Completed' : 'Pending',
        duration: taskResult ? taskResult.duration : null,
        efficiency: taskResult ? taskResult.efficiency : null,
        month: task.month,
        lateTask: isCompleted ? (dayComparison > 0 ? 'Yes' : 'No') : null,
        queries: task.queries ?? null,
        queryStatus: task.queryStatus ?? null
    }
}

server.get('/admin/employee/list', (req,res,next)=>{
    Task.find().sort({createdAt:-1}).then((tasks)=>{
        res.status(200).json(tasks.map(toEmployeeTaskListItem))
    }).catch((err)=>{
        console.error("Error while fetching employee task list",err);
        res.status(500).json({message:'Internal server error'})
    })
})

server.get('/admin/task/:taskId', (req,res,next)=>{
    const { taskId } = req.params;

    if(!mongoose.Types.ObjectId.isValid(taskId)){
        return res.status(400).json({message:'Invalid taskId'})
    }

    Task.findById(taskId).then((task)=>{
        if(!task){
            return res.status(404).json({message:'Task not found'})
        }
        res.status(200).json(toEmployeeTaskListItem(task))
    }).catch((err)=>{
        console.error("Error while fetching task",err);
        res.status(500).json({message:'Internal server error'})
    })
})

server.put('/admin/task/edit', (req,res,next)=>{
    const { taskId, employeeIdOrName, managerName, designation, department, taskName, frequency, dueDate, month } = req.body || {};

    if(!employeeIdOrName || !managerName || !designation || !department || !taskName || !frequency || !dueDate || !month){
        return res.status(400).json({message:'employeeIdOrName, managerName, designation, department, taskName, frequency, dueDate and month are required'})
    }

    findEmployeeByIdOrName(employeeIdOrName).then((employee)=>{
        if(!employee){
            return res.status(404).json({message:'Employee not found'})
        }

        const findTask = taskId && mongoose.Types.ObjectId.isValid(taskId)
            ? Task.findOne({_id: taskId, employee: employee._id})
            : Task.findOne({employee: employee._id, taskName: new RegExp(`^${taskName}$`,'i')}).sort({createdAt:-1});

        return findTask.then((task)=>{
            if(!task){
                return res.status(404).json({message:'Task not found for this employee'})
            }


            task.month= month;

            return task.save().then((updatedTask)=>{
                return unlinkTaskFromManagerLogins(previousManagerName, previousEmployeeName, updatedTask._id)
                    .then(()=> removeTaskIdFromEmployeeLogin(previousEmployeeName, updatedTask._id))
                    .then(()=> linkTaskToManagerLogins(updatedTask))
                    .then(()=> addTaskIdToEmployeeLogin(updatedTask.employeeName, updatedTask._id))
                    .then(()=>{
                        res.status(200).json({message:'Task updated successfully', task: updatedTask})
                    })
            })
        })
    }).catch((err)=>{
        console.error("Error while editing task",err);
        res.status(500).json({message:'Internal server error'})
    })
})

function completeTaskHandler(req,res,next){
    const { taskId } = req.body || {};

    if(!taskId || !mongoose.Types.ObjectId.isValid(taskId)){
        return res.status(400).json({message:'A valid taskId is required'})
    }

    Task.findById(taskId).then((task)=>{
        if(!task){
            return res.status(404).json({message:'Task not found'})
        }

        if(task.completedAt){
            return res.status(200).json({message:'Task is already completed', task: toEmployeeTaskListItem(task)})
        }

        task.completedAt= new Date();

        return task.save().then((updatedTask)=>{
            res.status(200).json({message:'Task marked as completed', task: toEmployeeTaskListItem(updatedTask)})
        })
    }).catch((err)=>{
        console.error("Error while completing task",err);
        res.status(500).json({message:'Internal server error'})
    })
}

server.put('/manager/task/complete', completeTaskHandler)
server.put('/employee/task/complete', completeTaskHandler)

async function findTasksOfManager(managerName){
    const managerNameMatch= new RegExp(`^${managerName}$`,'i');

    const managerAsEmployee= await Employee.findOne({employeeName: managerNameMatch});

    const managerTasks= managerAsEmployee
        ? await Task.find({employee: managerAsEmployee._id}).sort({createdAt:-1})
        : [];

    const employeeTasks= await Task.find({managerName: managerNameMatch}).sort({createdAt:-1});

    return { managerAsEmployee, managerTasks, employeeTasks };
}

server.get('/manager-tasks/:managerName', async (req,res,next)=>{
    const managerName= req.params.managerName;

    try{
        const { managerTasks, employeeTasks }= await findTasksOfManager(managerName);

        return res.status(200).json({
            managerName: managerName,
            managerTasks: managerTasks.map(toEmployeeTaskListItem),
            employeeTasks: employeeTasks.map(toEmployeeTaskListItem)
        });

    }catch(error){
        console.error('Error while fetching manager tasks:',error);
        return res.status(500).json({message:'Internal server error'});
    }
})


server.get('/manager-task-ids/:userName', (req,res,next)=>{
    const userName= req.params.userName;

    ManagerLogin.findOne({userName: userName}).select('-password').populate('managerTaskIds').populate('employeeTaskIds').then((managerLogin)=>{
        if(managerLogin){
            res.status(200).json({managerLogin: managerLogin})
        }else{
            res.status(404).json({message:'Manager login not found'})
        }
    }).catch((err)=>{
        console.error("Error while fetching manager taskIds",err);
        res.status(500).json({message:'Internal server error'})
    })
})

async function toPopulatedTaskList(tasks){
    const populatedTasks= [];

    for(const task of tasks){
        if(!task){
            continue;
        }
        const employee= await Employee.findById(task.employee);
        const item= { ...toEmployeeTaskListItem(task), employee };
        populatedTasks.push(item);
    }

    return populatedTasks;
}

server.get('/populated-manager-tasks/:userName', async (req,res,next)=>{
    const userName= req.params.userName;

    try{
        const managerLogin= await ManagerLogin.findOne({userName: userName})
            .populate('managerTaskIds')
            .populate('employeeTaskIds');

        if(!managerLogin){
            return res.status(404).json({message:'manager login not found'});
        }

        const response= {};
        response.managerName= managerLogin.managerName ?? null;
        response.managerTasks= await toPopulatedTaskList(managerLogin.managerTaskIds);
        response.employeeTasks= await toPopulatedTaskList(managerLogin.employeeTaskIds);
        response.managerTaskCount= response.managerTasks.length;
        response.employeeTaskCount= response.employeeTasks.length;

        return res.status(200).json({managerDashboard: response});

    }catch(error){
        console.error('Error in populated-manager-tasks:',error);
        return res.status(500).json({message:'internal server error'});
    }
})


server.post('/sync-manager-tasks', async (req,res,next)=>{
    try{
        const managerLogins= await ManagerLogin.find();
        const syncedManagers= [];

        for(const managerLogin of managerLogins){
            if(!managerLogin.managerName){
                syncedManagers.push({
                    userName: managerLogin.userName,
                    managerName: null,
                    managerTaskCount: 0,
                    employeeTaskCount: 0
                });
                continue;
            }

            const { managerTasks, employeeTasks }= await findTasksOfManager(managerLogin.managerName);

            managerLogin.managerTaskIds= managerTasks.map((task)=> task._id);
            managerLogin.employeeTaskIds= employeeTasks.map((task)=> task._id);
            await managerLogin.save();

            syncedManagers.push({
                userName: managerLogin.userName,
                managerName: managerLogin.managerName,
                managerTaskCount: managerTasks.length,
                employeeTaskCount: employeeTasks.length
            });
        }

        return res.status(200).json({message:'Manager taskIds synced', managers: syncedManagers});

    }catch(error){
        console.error('Error in sync-manager-tasks:',error);
        return res.status(500).json({message:'internal server error'});
    }
})


server.post('/admin/employee/login/create', async (req,res,next)=>{
    const { userName, password, employeeName } = req.body || {};

    if(!userName || !password || !employeeName){
        return res.status(400).json({message:'userName, password and employeeName are required'})
    }

    try{
        const employee= await Employee.findOne({employeeName: new RegExp(`^${employeeName}$`,'i')});

        if(!employee){
            return res.status(404).json({message:'No employee found with that employeeName'});
        }

        const existingLogin= await EmployeeLogin.findOne({userName: userName});

        if(existingLogin){
            return res.status(409).json({message:'An employee login with this userName already exists'});
        }

        const employeeLogin= new EmployeeLogin({
            userName,
            password,
            employeeName: employee.employeeName,
            taskIds: []
        });

        const tasks= await Task.find({employee: employee._id});
        employeeLogin.taskIds= tasks.map((task)=> task._id);

        const savedLogin= await employeeLogin.save();

        return res.status(201).json({
            message:'Employee login created successfully',
            employeeLogin: {
                _id: savedLogin._id,
                userName: savedLogin.userName,
                employeeName: savedLogin.employeeName,
                taskIds: savedLogin.taskIds
            }
        });

    }catch(error){
        console.error('Error while creating employee login:',error);
        return res.status(500).json({message:'Internal server error'});
    }
})


server.get('/populated-employee-tasks/:userName', async (req,res,next)=>{
    const userName= req.params.userName;

    try{
        const employeeLogin= await EmployeeLogin.findOne({userName: userName}).populate('taskIds');

        if(!employeeLogin){
            return res.status(404).json({message:'employee login not found'});
        }

        const response= {};
        response.employeeName= employeeLogin.employeeName ?? null;
        response.tasks= await toPopulatedTaskList(employeeLogin.taskIds);
        response.taskCount= response.tasks.length;

        return res.status(200).json({employeeDashboard: response});

    }catch(error){
        console.error('Error in populated-employee-tasks:',error);
        return res.status(500).json({message:'internal server error'});
    }
})


server.post('/sync-employee-tasks', async (req,res,next)=>{
    try{
        const employeeLogins= await EmployeeLogin.find();
        const syncedEmployees= [];

        for(const employeeLogin of employeeLogins){
            if(!employeeLogin.employeeName){
                syncedEmployees.push({
                    userName: employeeLogin.userName,
                    employeeName: null,
                    taskCount: 0
                });
                continue;
            }

            const employee= await Employee.findOne({employeeName: new RegExp(`^${employeeLogin.employeeName}$`,'i')});
            const tasks= employee ? await Task.find({employee: employee._id}) : [];

            employeeLogin.taskIds= tasks.map((task)=> task._id);
            await employeeLogin.save();

            syncedEmployees.push({
                userName: employeeLogin.userName,
                employeeName: employeeLogin.employeeName,
                taskCount: tasks.length
            });
        }

        return res.status(200).json({message:'Employee taskIds synced', employees: syncedEmployees});

    }catch(error){
        console.error('Error in sync-employee-tasks:',error);
        return res.status(500).json({message:'internal server error'});
    }
})

mongoose.connect(process.env.MONGODB_URI).then(() => {
  console.log('Connected to MongoDB');

  server.listen(3000, () => {
    console.log(`Server is running on http://localhost:3000`);
  });
}).catch((err) => {
  console.error('Failed to connect to MongoDB', err);
  process.exit(1);
});
