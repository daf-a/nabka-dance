const express = require('express');
const path = require('path');
const fs = require('fs').promises;
const session = require('express-session');
const bcrypt = require('bcrypt');
const bodyParser = require('body-parser');
const multer = require('multer');

const app = express();
const port = process.env.PORT || 3011;
const saltRounds = 10;

// Middleware
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(session({
    secret: 'your-very-secret-key-change-it',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }, // Для HTTP. Для HTTPS установите 'true'
}));

// Middleware для проверки аутентификации
const isAuthenticated = (req, res, next) => {
    if (req.session.user) {
        return next();
    }
    res.status(401).json({ message: 'Не авторизован' });
};

// Middleware для проверки прав администратора
const isAdmin = (req, res, next) => {
    if (req.session.user && req.session.user.role === 'admin') {
        return next();
    }
    res.status(403).json({ message: 'Доступ запрещен' });
};

// Пути к файлам DB
const dbPath = path.join(__dirname, 'db');
const usersPath = path.join(dbPath, 'users.json');
const teachersPath = path.join(dbPath, 'teachers.json');
const stylesPath = path.join(dbPath, 'styles.json');
const schedulePath = path.join(dbPath, 'schedule.json');


// --- Настройка для загрузки файлов ---
const uploadDir = path.join(__dirname, '..', 'public', 'uploads', 'images');

// Убедимся, что директория для загрузок существует
fs.mkdir(uploadDir, { recursive: true }).catch(console.error);

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // Генерируем уникальное имя файла, чтобы избежать конфликтов
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ storage: storage });


// Хелпер для чтения JSON файла
const readJsonFile = async (filePath) => {
    try {
        await fs.access(filePath);
        const data = await fs.readFile(filePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        if (error.code === 'ENOENT') { // Если файл не существует, создаем его с пустым массивом
            await fs.writeFile(filePath, '[]', 'utf8');
            return [];
        }
        throw error;
    }
};

// Хелпер для записи в JSON файл
const writeJsonFile = (filePath, data) => {
    return fs.writeFile(filePath, JSON.stringify(data, null, 4), 'utf8');
};

// --- API для аутентификации ---

app.post('/api/register', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ message: 'Имя пользователя и пароль обязательны' });
    }
    try {
        const users = await readJsonFile(usersPath);
        if (users.find(u => u.username === username)) {
            return res.status(409).json({ message: 'Пользователь с таким именем уже существует' });
        }
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        const newUser = {
            id: users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1,
            username,
            password: hashedPassword,
            role: users.length === 0 ? 'admin' : 'user', // Первый пользователь - админ
            email: '',
            bio: ''
        };
        users.push(newUser);
        await writeJsonFile(usersPath, users);
        res.status(201).json({ message: 'Регистрация прошла успешно' });
    } catch (err) {
        res.status(500).json({ message: 'Ошибка сервера при регистрации' });
    }
});

app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const users = await readJsonFile(usersPath);
        const user = users.find(u => u.username === username);
        if (user && await bcrypt.compare(password, user.password)) {
            req.session.user = { id: user.id, username: user.username, role: user.role };
            res.json({ message: 'Вход выполнен успешно', user: req.session.user });
        } else {
            res.status(401).json({ message: 'Неверное имя пользователя или пароль' });
        }
    } catch (err) {
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

app.get('/api/logout', (req, res) => {
    req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.json({ message: 'Вы успешно вышли' });
    });
});

// --- API Профиля ---

app.get('/api/profile', isAuthenticated, async (req, res) => {
    try {
        const users = await readJsonFile(usersPath);
        const user = users.find(u => u.id === req.session.user.id);
        if (!user) return res.status(404).json({ message: 'Пользователь не найден' });
        const { password, ...safeUser } = user;
        res.json(safeUser);
    } catch (err) {
        res.status(500).json({ message: 'Ошибка чтения профиля' });
    }
});

app.put('/api/profile', isAuthenticated, async (req, res) => {
    const { email, bio } = req.body;
    try {
        let users = await readJsonFile(usersPath);
        const userIndex = users.findIndex(u => u.id === req.session.user.id);
        if (userIndex === -1) return res.status(404).json({ message: 'Пользователь не найден' });
        
        users[userIndex].email = email ?? users[userIndex].email;
        users[userIndex].bio = bio ?? users[userIndex].bio;
        
        await writeJsonFile(usersPath, users);
        res.json({ message: 'Профиль успешно обновлен' });
    } catch (err) {
        res.status(500).json({ message: 'Ошибка сервера при обновлении профиля' });
    }
});

app.put('/api/profile/password', isAuthenticated, async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: 'Текущий и новый пароли обязательны' });
    }
    try {
        let users = await readJsonFile(usersPath);
        const userIndex = users.findIndex(u => u.id === req.session.user.id);
        if (userIndex === -1) return res.status(404).json({ message: 'Пользователь не найден' });

        const user = users[userIndex];
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Текущий пароль неверен' });
        }

        users[userIndex].password = await bcrypt.hash(newPassword, saltRounds);
        await writeJsonFile(usersPath, users);
        res.json({ message: 'Пароль успешно изменен' });
    } catch (err) {
        res.status(500).json({ message: 'Ошибка сервера при смене пароля' });
    }
});

// --- Публичные API ---

app.get('/api/teachers', async (req, res) => res.json(await readJsonFile(teachersPath)));
app.get('/api/styles', async (req, res) => res.json(await readJsonFile(stylesPath)));
app.get('/api/schedule', async (req, res) => res.json(await readJsonFile(schedulePath)));

// --- API Админа ---

const getFilePath = (type) => {
    switch (type) {
        case 'teachers': return teachersPath;
        case 'styles': return stylesPath;
        case 'schedule': return schedulePath;
        default: return null;
    }
};

app.get('/api/admin/data', isAdmin, async (req, res) => {
    try {
        const [teachers, styles, schedule] = await Promise.all([
            readJsonFile(teachersPath),
            readJsonFile(stylesPath),
            readJsonFile(schedulePath)
        ]);
        res.json({ teachers, styles, schedule });
    } catch (err) {
        res.status(500).json({ message: 'Ошибка чтения данных для админки' });
    }
});

// Middleware для загрузки одного файла с именем поля 'imageFile'
const fileUploadMiddleware = upload.single('imageFile');

app.post('/api/admin/:type', isAdmin, fileUploadMiddleware, async (req, res) => {
    const { type } = req.params;
    const filePath = getFilePath(type);
    if (!filePath) return res.status(400).json({ message: 'Неверный тип данных' });

    try {
        const items = await readJsonFile(filePath);
        const newItemData = { ...req.body };

        // Если был загружен файл, добавляем его путь в данные
        if (req.file) {
            const imageUrl = `/uploads/images/${req.file.filename}`;
            // В зависимости от типа, записываем в нужное поле ('photo' или 'image')
            if (type === 'teachers') {
                newItemData.photo = imageUrl;
            } else if (type === 'styles') {
                newItemData.image = imageUrl;
            }
        }

        const newItem = {
            id: items.length > 0 ? Math.max(...items.map(i => i.id)) + 1 : 1,
            ...newItemData
        };

        if (type === 'teachers' && typeof newItem.styles === 'string') {
            newItem.styles = newItem.styles.split(',').map(s => s.trim());
        }
        items.push(newItem);
        await writeJsonFile(filePath, items);
        res.status(201).json({ message: 'Элемент успешно добавлен', item: newItem });
    } catch (err) {
        console.error(`Ошибка при добавлении элемента в ${type}:`, err);
        res.status(500).json({ message: 'Ошибка сервера при добавлении элемента' });
    }
});

app.delete('/api/admin/:type/:id', isAdmin, async (req, res) => {
    const { type, id } = req.params;
    const filePath = getFilePath(type);
    if (!filePath) return res.status(400).json({ message: 'Неверный тип данных' });

    try {
        let items = await readJsonFile(filePath);
        const initialLength = items.length;
        items = items.filter(item => item.id !== parseInt(id));
        if (items.length === initialLength) {
            return res.status(404).json({ message: 'Элемент не найден' });
        }
        await writeJsonFile(filePath, items);
        res.json({ message: 'Элемент успешно удален' });
    } catch (err) {
        res.status(500).json({ message: 'Ошибка сервера при удалении элемента' });
    }
});

// --- SPA Fallback ---
// Отдаем index.html для всех остальных запросов, чтобы работал роутер на фронте
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(port, () => {
    console.log(`Сервер запущен на http://localhost:${port}`);
});