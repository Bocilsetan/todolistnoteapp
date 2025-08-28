const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const serverless = require('serverless-http');
const fs = require('fs');

const app = express();

// --- Path ke file database JSON (HANYA UNTUK MEMBACA DATA AWAL) ---
const todosPath = path.join(__dirname, '../data/todos.json');
const notesPath = path.join(__dirname, '../data/notes.json');

// --- PERBAIKAN: Gunakan data di memori, bukan file ---
let todos = JSON.parse(fs.readFileSync(todosPath, 'utf-8'));
let notes = JSON.parse(fs.readFileSync(notesPath, 'utf-8'));

// --- Konfigurasi Middleware ---
app.set('views', path.join(__dirname, '../views'));
app.set('view engine', 'ejs');
app.use(bodyParser.urlencoded({ extended: true }));


// --- Fungsi Pengecekan Deadline ---
function checkDeadlines(todos) {
    const now = new Date();
    todos.forEach(todo => {
        if (!todo.completed && todo.deadline && new Date(todo.deadline) < now) {
            todo.status = 'Overdue';
        } else {
            todo.status = 'On-Time';
        }
    });
    return todos;
}

// --- Rute Utama ---
app.get('/', (req, res) => {
    const now = new Date();
    const upcomingTodos = todos.filter(todo => 
        !todo.completed && 
        todo.deadline && 
        new Date(todo.deadline) > now
    );
    upcomingTodos.sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
    const nearestTodo = upcomingTodos.length > 0 ? upcomingTodos[0] : null;
    res.render('index', { 
        title: 'Dashboard',
        upcomingTodo: nearestTodo 
    });
});

// --- Rute untuk Fitur To-Do List ---
app.get('/todos', (req, res) => {
    let checkedTodos = checkDeadlines(todos);
    res.render('todos', { 
        title: 'To-Do List', 
        todos: checkedTodos 
    });
});
app.post('/todos/add', (req, res) => {
    const { task, deadline } = req.body;
    if (task && task.trim() !== '') {
        const newTodo = {
            id: todos.length > 0 ? Math.max(...todos.map(t => t.id)) + 1 : 1,
            task: task,
            completed: false,
            createdAt: new Date().toISOString(),
            deadline: deadline ? new Date(`${deadline}T23:59:59`).toISOString() : null,
            status: 'On-Time'
        };
        todos.push(newTodo);
        // TIDAK ADA writeData
    }
    res.redirect('/todos');
});
app.get('/todos/toggle/:id', (req, res) => {
    const todo = todos.find(t => t.id === parseInt(req.params.id));
    if (todo) { todo.completed = !todo.completed; }
    // TIDAK ADA writeData
    res.redirect('/todos');
});
app.get('/todos/delete/:id', (req, res) => {
    todos = todos.filter(t => t.id !== parseInt(req.params.id));
    // TIDAK ADA writeData
    res.redirect('/todos');
});

// --- Rute untuk Fitur Catatan (Notes) ---
app.get('/notes', (req, res) => {
    res.render('notes', { 
        title: 'Aplikasi Catatan', 
        notes: notes 
    });
});
app.post('/notes/add', (req, res) => {
    const { title, content, deadline } = req.body;
    if (title && title.trim() !== '' && content && content.trim() !== '') {
        const newNote = {
            id: notes.length > 0 ? Math.max(...notes.map(n => n.id)) + 1 : 1,
            title: title,
            content: content,
            createdAt: new Date().toISOString(),
            deadline: deadline ? new Date(`${deadline}T23:59:59`).toISOString() : null
        };
        notes.push(newNote);
        // TIDAK ADA writeData
    }
    res.redirect('/notes');
});
app.get('/notes/:id', (req, res) => {
    const note = notes.find(n => n.id === parseInt(req.params.id));
    if (note) {
        res.render('note-detail', { title: note.title, note: note });
    } else {
        res.status(404).send('Catatan tidak ditemukan');
    }
});
app.post('/notes/save/:id', (req, res) => {
    const note = notes.find(n => n.id === parseInt(req.params.id));
    if (note) {
        note.content = req.body.content;
        // TIDAK ADA writeData
        res.redirect(`/notes/${note.id}`);
    } else {
        res.status(404).send('Catatan tidak ditemukan');
    }
});
app.get('/notes/delete/:id', (req, res) => {
    notes = notes.filter(n => n.id !== parseInt(req.params.id));
    // TIDAK ADA writeData
    res.redirect('/notes');
});

// --- Export handler untuk Netlify ---
module.exports.handler = serverless(app);
