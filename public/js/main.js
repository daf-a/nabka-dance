// --- SPA Router ---

const navigateTo = (url) => {
    history.pushState(null, null, url);
    router();
};

const router = async () => {
    const routes = {
        '/': { view: initHomePage, title: 'Главная' },
        '/schedule': { view: initSchedulePage, title: 'Расписание' },
        '/teachers': { view: initTeachersPage, title: 'Преподаватели' },
        '/styles': { view: initStylesPage, title: 'Стили' },
        '/contact': { view: initContactPage, title: 'Контакты' },
        '/login': { view: initLoginPage, title: 'Вход' },
        '/register': { view: initRegisterPage, title: 'Регистрация' },
        '/profile': { view: initProfilePage, title: 'Профиль' },
        '/admin': { view: initAdminPage, title: 'Админ-панель' }
    };

const path = window.location.pathname;
    const route = routes[path] || { view: initNotFoundPage, title: '404 Не найдено' };

    const main = document.getElementById('main-content');
    main.innerHTML = ''; // Очищаем контент
    document.title = `Nabka - ${route.title}`;

    await updateNav(); // Обновляем навигацию
    route.view(main); // Рендерим страницу
};

window.addEventListener('popstate', router);

document.addEventListener('DOMContentLoaded', () => {
    document.body.addEventListener('click', e => {
        if (e.target.matches('[data-link]')) {
            e.preventDefault();
            navigateTo(e.target.href);
        }
    });
    router();
});


// --- Navigation ---

const updateNav = async () => {
    const navLinks = document.getElementById('nav-links');
    let navHTML = `
        <li><a href="/" data-link>Главная</a></li>
        <li><a href="/schedule" data-link>Расписание</a></li>
        <li><a href="/teachers" data-link>Преподаватели</a></li>
        <li><a href="/styles" data-link>Стили</a></li>
        <li><a href="/contact" data-link>Контакты</a></li>
    `;

    try {
        const response = await fetch('/api/profile');
        if (response.ok) {
            const user = await response.json();
            navHTML += `<li><a href="/profile" data-link>Профиль (${user.username})</a></li>`;
            if (user.role === 'admin') {
                navHTML += `<li><a href="/admin" data-link>Админ</a></li>`;
            }
            navHTML += `<li><a href="#" id="logout-btn">Выход</a></li>`;
        } else {
            navHTML += `<li><a href="/login" data-link>Вход</a></li>`;
            navHTML += `<li><a href="/register" data-link>Регистрация</a></li>`;
        }
    } catch (error) {
        console.error("Ошибка при проверке сессии:", error);
        navHTML += `<li><a href="/login" data-link>Вход</a></li>`;
        navHTML += `<li><a href="/register" data-link>Регистрация</a></li>`;
    }
    
    navLinks.innerHTML = navHTML;

    // Подсветка активной ссылки
    const currentPath = window.location.pathname;
    navLinks.querySelectorAll('a').forEach(link => {
        if (link.getAttribute('href') === currentPath) {
            link.classList.add('active');
        }
    });

    // Обработчик для кнопки выхода
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            await fetch('/api/logout');
            navigateTo('/');
        });
    }
};


// --- Page Views ---

const initHomePage = (main) => {
    main.innerHTML = `
        <div style="text-align: center; padding: 4rem 0;">
            <h2 style="font-size: 3rem; margin-bottom: 1rem;">Добро пожаловать в Nabka!</h2>
            <p style="font-size: 1.2rem; color: var(--text-secondary-color); max-width: 600px; margin: 0 auto 2rem auto;">Место, где танец становится частью вашей жизни. Откройте для себя новые стили и найдите своего преподавателя.</p>
            <a href="/schedule" class="btn" data-link>Посмотреть расписание</a>
        </div>
    `;
};

const initNotFoundPage = (main) => {
    main.innerHTML = `<h2>404 - Страница не найдена</h2>`;
};

const initLoginPage = (main) => {
    main.innerHTML = `
        <div class="auth-container">
            <h2>Вход</h2>
            <form id="login-form" class="auth-form">
                <div class="form-group">
                    <label for="username">Имя пользователя</label>
                    <input type="text" id="username" name="username" required>
                </div>
                <div class="form-group">
                    <label for="password">Пароль</label>
                    <input type="password" id="password" name="password" required>
                </div>
                <button type="submit">Войти</button>
                <div id="form-status"></div>
            </form>
        </div>
    `;
    const form = main.querySelector('#login-form');
    const status = main.querySelector('#form-status');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        if (response.ok) {
            status.style.color = 'green';
            status.textContent = result.message;
            navigateTo('/profile');
        } else {
            status.style.color = 'red';
            status.textContent = result.message;
        }
    });
};

const initRegisterPage = (main) => {
    main.innerHTML = `
        <div class="auth-container">
            <h2>Регистрация</h2>
            <form id="register-form" class="auth-form">
                <div class="form-group">
                    <label for="username">Имя пользователя</label>
                    <input type="text" id="username" name="username" required>
                </div>
                <div class="form-group">
                    <label for="password">Пароль</label>
                    <input type="password" id="password" name="password" required>
                </div>
                <button type="submit">Зарегистрироваться</button>
                <div id="form-status"></div>
            </form>
        </div>
    `;
    const form = main.querySelector('#register-form');
    const status = main.querySelector('#form-status');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        const response = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        if (response.ok) {
            status.style.color = 'green';
            status.textContent = result.message + ' Теперь вы можете войти.';
            form.reset();
            setTimeout(() => navigateTo('/login'), 2000);
        } else {
            status.style.color = 'red';
            status.textContent = result.message;
        }
    });
};

// Функция для инициализации страницы контактов
function initContactPage(main) {
    main.innerHTML = `
        <h2>Свяжитесь с нами</h2>
        <div class="contact-container">
            <form id="contact-form" class="contact-form">
                <div class="form-group"><label for="name">Ваше имя</label><input type="text" id="name" name="name" required></div>
                <div class="form-group"><label for="email">Ваш Email</label><input type="email" id="email" name="email" required></div>
                <div class="form-group"><label for="message">Сообщение</label><textarea id="message" name="message" rows="6" required></textarea></div>
                <button type="submit">Отправить</button>
            </form>
            <div id="form-status"></div>
        </div>
    `;
    const form = main.querySelector('#contact-form');
    const status = main.querySelector('#form-status');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        try {
            const response = await fetch('/api/contact-messages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const result = await response.json();
            if (response.ok) {
                status.style.color = 'green';
                status.textContent = result.message;
                form.reset();
            } else {
                status.style.color = 'red';
                status.textContent = result.message;
            }
        } catch (error) {
            console.error('Ошибка при отправке сообщения:', error);
            status.style.color = 'red';
            status.textContent = 'Произошла ошибка при отправке сообщения.';
        }
    });
}

// --- User Profile Page ---
const initProfilePage = async (main) => {
    main.innerHTML = '<h2>Мой профиль</h2><div id="profile-content">Загрузка данных профиля...</div>';
    const profileContent = main.querySelector('#profile-content');

    try {
        const response = await fetch('/api/profile');
        if (!response.ok) {
            if (response.status === 401) {
                profileContent.innerHTML = '<p>Вы не авторизованы. Пожалуйста, <a href="/login" data-link>войдите</a>.</p>';
            } else {
                throw new Error('Не удалось загрузить данные профиля');
            }
            return;
        }
        const user = await response.json();
        profileContent.innerHTML = `
            <div class="profile-container">
                <h2>Личный кабинет</h2>
                <div class="profile-info">
                    <p><strong>Имя пользователя:</strong> ${user.username}</p>
                    <p><strong>Роль:</strong> ${user.role === 'admin' ? 'Администратор' : 'Пользователь'}</p>
                    <p><strong>Email:</strong> ${user.email || 'Не указан'}</p>
                    <p><strong>О себе:</strong> ${user.bio || 'Не указано'}</p>
                </div>

                <div class="profile-forms">
                    <div class="profile-edit-form">
                        <h3>Редактировать профиль</h3>
                        <form id="edit-profile-form">
                            <div class="form-group">
                                <label>Email</label>
                                <input type="email" name="email" value="${user.email || ''}">
                            </div>
                            <div class="form-group">
                                <label>О себе</label>
                                <textarea name="bio" rows="3">${user.bio || ''}</textarea>
                            </div>
                            <button type="submit">Сохранить изменения</button>
                            <div class="form-status" id="edit-profile-status"></div>
                        </form>
                    </div>

                    <div class="profile-password-form">
                        <h3>Сменить пароль</h3>
                        <form id="change-password-form">
                            <div class="form-group">
                                <label>Текущий пароль</label>
                                <input type="password" name="currentPassword" required>
                            </div>
                            <div class="form-group">
                                <label>Новый пароль</label>
                                <input type="password" name="newPassword" required>
                            </div>
                            <button type="submit">Сменить пароль</button>
                            <div class="form-status" id="change-password-status"></div>
                        </form>
                    </div>
                </div>
            </div>
        `;

        // Обработчик для формы редактирования профиля
        const editForm = main.querySelector('#edit-profile-form');
        editForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const status = main.querySelector('#edit-profile-status');
            const formData = new FormData(editForm);
            const data = Object.fromEntries(formData.entries());

            try {
                const response = await fetch('/api/profile', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                const result = await response.json();
                status.style.color = response.ok ? 'green' : 'red';
                status.textContent = result.message;
                if (response.ok) {
                    setTimeout(() => initProfilePage(main), 1500); // Перезагружаем профиль для отображения изменений
                }
            } catch (error) {
                status.style.color = 'red';
                status.textContent = 'Ошибка обновления профиля';
            }
        });

        // Обработчик для формы смены пароля
        const passwordForm = main.querySelector('#change-password-form');
        passwordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const status = main.querySelector('#change-password-status');
            const formData = new FormData(passwordForm);
            const data = Object.fromEntries(formData.entries());

            try {
                const response = await fetch('/api/profile/password', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                const result = await response.json();
                status.style.color = response.ok ? 'green' : 'red';
                status.textContent = result.message;
                if (response.ok) {
                    passwordForm.reset();
                }
            } catch (error) {
                status.style.color = 'red';
                status.textContent = 'Ошибка смены пароля';
            }
        });

    } catch (error) {
        console.error('Ошибка при загрузке профиля:', error);
        profileContent.innerHTML = `<p style="color: red;">Ошибка: ${error.message}</p>`;
    }
};


// --- Старые функции, адаптированные для SPA ---

function initTeachersPage(main) {
    main.innerHTML = `<h2>Наши Преподаватели</h2><div class="teachers-container" id="teachers-list"></div>`;
    const teachersList = main.querySelector('#teachers-list');
    fetch('/api/teachers')
        .then(response => response.json())
        .then(data => {
            data.forEach(teacher => {
                const teacherCard = document.createElement('div');
                teacherCard.className = 'teacher-card';
                teacherCard.innerHTML = `
                    <img src="${teacher.photo}" alt="${teacher.name}">
                    <div class="teacher-card-content">
                        <h3>${teacher.name}</h3>
                        <p><strong>Стили:</strong> ${teacher.styles.join(', ')}</p>
                        <p>${teacher.description}</p>
                    </div>
                `;
                teachersList.appendChild(teacherCard);
            });
        })
        .catch(error => {
            console.error('Ошибка при загрузке данных о преподавателях:', error);
            teachersList.innerHTML = '<p>Не удалось загрузить информацию о преподавателях.</p>';
        });
}

function initStylesPage(main) {
    main.innerHTML = `<h2>Стили Танцев</h2><div class="styles-container" id="styles-list"></div>`;
    const stylesList = main.querySelector('#styles-list');
    fetch('/api/styles')
        .then(response => response.json())
        .then(data => {
            data.forEach(style => {
                const styleCard = document.createElement('div');
                styleCard.className = 'style-card';
                styleCard.innerHTML = `
                    <img src="${style.image}" alt="${style.name}">
                    <div class="style-card-content">
                        <h3>${style.name}</h3>
                        <p>${style.description}</p>
                    </div>
                `;
                stylesList.appendChild(styleCard);
            });
        })
        .catch(error => {
            console.error('Ошибка при загрузке данных о стилях:', error);
            stylesList.innerHTML = '<p>Не удалось загрузить информацию о стилях.</p>';
        });
}

function initSchedulePage(main) {
    main.innerHTML = `
        <h2>Расписание занятий</h2>
        <div class="schedule-filters">
            <select id="day-filter"><option value="all">Все дни</option></select>
            <select id="teacher-filter"><option value="all">Все преподаватели</option></select>
        </div>
        <table class="schedule-table">
            <thead><tr><th>День</th><th>Время</th><th>Стиль</th><th>Преподаватель</th></tr></thead>
            <tbody id="schedule-body"></tbody>
        </table>
    `;
    
    const scheduleBody = main.querySelector('#schedule-body');
    const dayFilter = main.querySelector('#day-filter');
    const teacherFilter = main.querySelector('#teacher-filter');
    let allScheduleData = [];

    const renderSchedule = (data) => {
        scheduleBody.innerHTML = '';
        if (data.length > 0) {
            data.forEach(item => {
                const row = document.createElement('tr');
                row.innerHTML = `<td>${item.day}</td><td>${item.time}</td><td>${item.style}</td><td>${item.teacher}</td>`;
                scheduleBody.appendChild(row);
            });
        } else {
            scheduleBody.innerHTML = '<tr><td colspan="4">Нет занятий, соответствующих вашему выбору.</td></tr>';
        }
    };

    const applyFilters = () => {
        let filteredData = allScheduleData.filter(item => 
            (dayFilter.value === 'all' || item.day === dayFilter.value) &&
            (teacherFilter.value === 'all' || item.teacher === teacherFilter.value)
        );
        renderSchedule(filteredData);
    };

    fetch('/api/schedule')
        .then(response => response.json())
        .then(data => {
            allScheduleData = data;
            [...new Set(data.map(item => item.day))].forEach(day => dayFilter.appendChild(new Option(day, day)));
            [...new Set(data.map(item => item.teacher))].forEach(t => teacherFilter.appendChild(new Option(t, t)));
            dayFilter.addEventListener('change', applyFilters);
            teacherFilter.addEventListener('change', applyFilters);
            renderSchedule(allScheduleData);
        })
        .catch(error => {
            console.error('Ошибка при загрузке расписания:', error);
            scheduleBody.innerHTML = '<tr><td colspan="4">Не удалось загрузить расписание.</td></tr>';
        });
}

// Функция для инициализации страницы контактов
function initContactPage(main) {
    main.innerHTML = `
        <h2>Свяжитесь с нами</h2>
        <div class="contact-container">
            <form id="contact-form" class="contact-form">
                <div class="form-group"><label for="name">Ваше имя</label><input type="text" id="name" name="name" required></div>
                <div class="form-group"><label for="email">Ваш Email</label><input type="email" id="email" name="email" required></div>
                <div class="form-group"><label for="message">Сообщение</label><textarea id="message" name="message" rows="6" required></textarea></div>
                <button type="submit">Отправить</button>
            </form>
            <div id="form-status"></div>
        </div>
    `;
    const form = main.querySelector('#contact-form');
    const status = main.querySelector('#form-status');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        try {
            const response = await fetch('/api/contact-messages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const result = await response.json();
            if (response.ok) {
                status.style.color = 'green';
                status.textContent = result.message;
                form.reset();
            } else {
                status.style.color = 'red';
                status.textContent = result.message;
            }
        } catch (error) {
            console.error('Ошибка при отправке сообщения:', error);
            status.style.color = 'red';
            status.textContent = 'Произошла ошибка при отправке сообщения.';
        }
    });
}

// --- Admin Page ---

const initAdminPage = async (main) => {
    main.innerHTML = '<h2>Админ-панель</h2><div id="admin-content">Загрузка...</div>';
    const adminContent = main.querySelector('#admin-content');

    try {
        const response = await fetch('/api/admin/data');
        if (!response.ok) {
            if (response.status === 403) {
                adminContent.innerHTML = '<p style="color: red;">Доступ запрещен. У вас нет прав администратора.</p>';
            } else {
                throw new Error('Не удалось загрузить данные администратора');
            }
            return;
        }
        const data = await response.json();
        renderAdminPanel(adminContent, data);
    } catch (error) {
        console.error('Ошибка при загрузке админ-панели:', error);
        adminContent.innerHTML = `<p style="color: red;">Ошибка: ${error.message}</p>`;
    }
};

const renderAdminPanel = (container, data) => {
    container.innerHTML = `
        <div class="admin-section">
            <h3>Управление преподавателями</h3>
            <form id="add-teacher-form" class="admin-form" data-type="teachers">
                <input type="text" name="name" placeholder="Имя" required>
                <input type="text" name="styles" placeholder="Стили (через запятую)" required>
                <label>Фото преподавателя:</label>
                <input type="file" name="imageFile" accept="image/*" required>
                <textarea name="description" placeholder="Описание" required></textarea>
                <button type="submit">Добавить преподавателя</button>
            </form>
            <div id="teachers-list" class="admin-list"></div>
        </div>
        <div class="admin-section">
            <h3>Управление стилями</h3>
            <form id="add-style-form" class="admin-form" data-type="styles">
                <input type="text" name="name" placeholder="Название стиля" required>
                <label>Изображение стиля:</label>
                <input type="file" name="imageFile" accept="image/*" required>
                <textarea name="description" placeholder="Описание" required></textarea>
                <button type="submit">Добавить стиль</button>
            </form>
            <div id="styles-list" class="admin-list"></div>
        </div>
        <div class="admin-section">
            <h3>Управление расписанием</h3>
            <form id="add-schedule-form" class="admin-form" data-type="schedule">
                <input type="text" name="day" placeholder="День" required>
                <input type="text" name="time" placeholder="Время (18:00-19:00)" required>
                <input type="text" name="style" placeholder="Стиль" required>
                <input type="text" name="teacher" placeholder="Преподаватель" required>
                <button type="submit">Добавить занятие</button>
            </form>
            <div id="schedule-list" class="admin-list"></div>
        </div>
    `;

    const renderLists = (data) => {
        const teachersList = container.querySelector('#teachers-list');
        teachersList.innerHTML = data.teachers.map(t => `
            <div class="admin-item">
                <span>${t.name}</span>
                <button class="delete-btn" data-id="${t.id}" data-type="teachers">Удалить</button>
            </div>`).join('');

        const stylesList = container.querySelector('#styles-list');
        stylesList.innerHTML = data.styles.map(s => `
            <div class="admin-item">
                <span>${s.name}</span>
                <button class="delete-btn" data-id="${s.id}" data-type="styles">Удалить</button>
            </div>`).join('');

        const scheduleList = container.querySelector('#schedule-list');
        scheduleList.innerHTML = data.schedule.map(item => `
            <div class="admin-item">
                <span>${item.day} ${item.time} - ${item.style}</span>
                <button class="delete-btn" data-id="${item.id}" data-type="schedule">Удалить</button>
            </div>`).join('');
    };

    renderLists(data);

    container.addEventListener('click', async (e) => {
        if (e.target.classList.contains('delete-btn')) {
            const { id, type } = e.target.dataset;
            if (!confirm('Вы уверены, что хотите удалить этот элемент?')) return;

            try {
                const response = await fetch(`/api/admin/${type}/${id}`, { method: 'DELETE' });
                if (response.ok) {
                    initAdminPage(document.getElementById('main-content')); // Перезагружаем админ-панель
                } else {
                    const result = await response.json();
                    alert(`Ошибка удаления: ${result.message}`);
                }
            } catch (error) {
                alert('Ошибка сети при удалении.');
            }
        }
    });

    container.querySelectorAll('.admin-form').forEach(form => {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const type = form.dataset.type;
            // Используем FormData для отправки файлов
            const formData = new FormData(form);

            try {
                const response = await fetch(`/api/admin/${type}`, {
                    method: 'POST',
                    // Не устанавливаем Content-Type, браузер сделает это сам для FormData
                    body: formData
                });
                if (response.ok) {
                    initAdminPage(document.getElementById('main-content')); // Перезагружаем админ-панель
                } else {
                    const result = await response.json();
                    alert(`Ошибка добавления: ${result.message}`);
                }
            } catch (error) {
                alert('Ошибка сети при добавлении.');
            }
        });
    });
};

// Новая функция для обновления всех секций админ-панели
const refreshAllAdminManagers = () => {
    const scheduleManager = document.querySelector('#schedule-manager');
    const teacherManager = document.querySelector('#teacher-manager');
    const styleManager = document.querySelector('#style-manager');
    if (scheduleManager) initScheduleManager(scheduleManager);
    if (teacherManager) initTeacherManager(teacherManager);
    if (styleManager) initStyleManager(styleManager);
};


const initScheduleManager = async (container) => {
    container.innerHTML = 'Загрузка расписания...';
    
    const fetchAndRenderSchedule = async () => {
        try {
            // Fetch all necessary data in parallel
            const [scheduleRes, teachersRes, stylesRes] = await Promise.all([
                fetch('/api/schedule'),
                fetch('/api/teachers'),
                fetch('/api/styles')
            ]);

            if (!scheduleRes.ok || !teachersRes.ok || !stylesRes.ok) {
                throw new Error('Failed to fetch all required data');
            }

            const schedule = await scheduleRes.json();
            const teachers = await teachersRes.json();
            const styles = await stylesRes.json();
            
            const teacherOptions = teachers.map(t => `<option value="${t.name}">${t.name}</option>`).join('');
            const styleOptions = styles.map(s => `<option value="${s.name}">${s.name}</option>`).join('');

            const addFormHTML = `
                <h4>Добавить занятие</h4>
                <form id="add-schedule-form" class="admin-form">
                    <div class="form-group"><label>День</label><input type="text" name="day" required></div>
                    <div class="form-group"><label>Время</label><input type="text" name="time" placeholder="18:00 - 19:00" required></div>
                    <div class="form-group">
                        <label>Стиль</label>
                        <select name="style" required>
                            ${styleOptions}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Преподаватель</label>
                        <select name="teacher" required>
                            ${teacherOptions}
                        </select>
                    </div>
                    <button type="submit">Добавить</button>
                    <div class="form-status"></div>
                </form>
            `;

            let scheduleTableHTML = `
                <h4>Текущее расписание</h4>
                <table class="schedule-table">
                    <thead><tr><th>День</th><th>Время</th><th>Стиль</th><th>Преподаватель</th><th>Действие</th></tr></thead>
                    <tbody>
                        ${schedule.map(item => `
                            <tr data-id="${item.id}">
                                <td>${item.day}</td>
                                <td>${item.time}</td>
                                <td>${item.style}</td>
                                <td>${item.teacher}</td>
                                <td><button class="delete-btn" data-id="${item.id}">Удалить</button></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
            
            container.innerHTML = addFormHTML + scheduleTableHTML;
            
            const addForm = container.querySelector('#add-schedule-form');
            addForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const formData = new FormData(addForm);
                const data = Object.fromEntries(formData.entries());
                const status = addForm.querySelector('.form-status');

                const res = await fetch('/api/schedule', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });

                if (res.ok) {
                    status.style.color = 'green';
                    status.textContent = 'Занятие добавлено!';
                    addForm.reset();
                    refreshAllAdminManagers(); // Используем центральную функцию
                } else {
                    const result = await res.json();
                    status.style.color = 'red';
                    status.textContent = 'Ошибка: ' + result.message;
                }
            });

            container.querySelectorAll('.delete-btn').forEach(button => {
                button.addEventListener('click', async (e) => {
                    const id = e.target.dataset.id;
                    if (confirm('Вы уверены, что хотите удалить это занятие?')) {
                        const res = await fetch(`/api/schedule/${id}`, { method: 'DELETE' });
                        if (res.ok) {
                            refreshAllAdminManagers(); // Используем центральную функцию
                        } else {
                            alert('Ошибка при удалении.');
                        }
                    }
                });
            });

        } catch (error) {
            container.innerHTML = '<p>Не удалось загрузить расписание.</p>';
            console.error(error);
        }
    };

    await fetchAndRenderSchedule();
};

const initTeacherManager = async (container) => {
    container.innerHTML = 'Загрузка преподавателей...';
    const fetchAndRenderTeachers = async () => {
        try {
            const response = await fetch('/api/teachers');
            if (!response.ok) throw new Error('Failed to fetch teachers');
            const teachers = await response.json();

            const addFormHTML = `
                <h4>Добавить преподавателя</h4>
                <form id="add-teacher-form" class="admin-form">
                    <div class="form-group"><label>Имя</label><input type="text" name="name" required></div>
                    <div class="form-group"><label>Фото (URL)</label><input type="text" name="photo" placeholder="/images/teacher.png" required></div>
                    <div class="form-group"><label>Описание</label><textarea name="description" rows="3" required></textarea></div>
                    <div class="form-group"><label>Стили (через запятую)</label><input type="text" name="styles" placeholder="Hip-Hop, K-pop" required></div>
                    <button type="submit">Добавить</button>
                    <div class="form-status"></div>
                </form>
            `;

            const teachersTableHTML = `
                <h4>Текущие преподаватели</h4>
                <table class="schedule-table">
                    <thead><tr><th>Имя</th><th>Стили</th><th>Действие</th></tr></thead>
                    <tbody>
                        ${teachers.map(teacher => `
                            <tr data-id="${teacher.id}">
                                <td>${teacher.name}</td>
                                <td>${teacher.styles.join(', ')}</td>
                                <td><button class="delete-btn" data-id="${teacher.id}">Удалить</button></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;

            container.innerHTML = addFormHTML + teachersTableHTML;

            const addForm = container.querySelector('#add-teacher-form');
            addForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const formData = new FormData(addForm);
                const data = Object.fromEntries(formData.entries());
                data.styles = data.styles.split(',').map(s => s.trim()); // Преобразуем строку стилей в массив
                const status = addForm.querySelector('.form-status');

                const res = await fetch('/api/teachers', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });

                if (res.ok) {
                    status.style.color = 'green';
                    status.textContent = 'Преподаватель добавлен!';
                    addForm.reset();
                    refreshAllAdminManagers();
                } else {
                    const result = await res.json();
                    status.style.color = 'red';
                    status.textContent = 'Ошибка: ' + result.message;
                }
            });

            container.querySelectorAll('.delete-btn').forEach(button => {
                button.addEventListener('click', async (e) => {
                    const id = e.target.dataset.id;
                    if (confirm('Вы уверены, что хотите удалить этого преподавателя?')) {
                        const res = await fetch(`/api/teachers/${id}`, { method: 'DELETE' });
                        if (res.ok) {
                            refreshAllAdminManagers();
                        } else {
                            alert('Ошибка при удалении преподавателя.');
                        }
                    }
                });
            });

        } catch (error) {
            container.innerHTML = '<p>Не удалось загрузить преподавателей.</p>';
            console.error(error);
        }
    };
    await fetchAndRenderTeachers();
};

const initStyleManager = async (container) => {
    container.innerHTML = 'Загрузка стилей...';
    const fetchAndRenderStyles = async () => {
        try {
            const response = await fetch('/api/styles');
            if (!response.ok) throw new Error('Failed to fetch styles');
            const styles = await response.json();

            const addFormHTML = `
                <h4>Добавить стиль</h4>
                <form id="add-style-form" class="admin-form">
                    <div class="form-group"><label>Название</label><input type="text" name="name" required></div>
                    <div class="form-group"><label>Изображение (URL)</label><input type="text" name="image" placeholder="/images/style.png" required></div>
                    <div class="form-group"><label>Описание</label><textarea name="description" rows="3" required></textarea></div>
                    <button type="submit">Добавить</button>
                    <div class="form-status"></div>
                </form>
            `;

            const stylesTableHTML = `
                <h4>Текущие стили</h4>
                <table class="schedule-table">
                    <thead><tr><th>Название</th><th>Действие</th></tr></thead>
                    <tbody>
                        ${styles.map(style => `
                            <tr data-id="${style.id}">
                                <td>${style.name}</td>
                                <td><button class="delete-btn" data-id="${style.id}">Удалить</button></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;

            container.innerHTML = addFormHTML + stylesTableHTML;

            const addForm = container.querySelector('#add-style-form');
            addForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const formData = new FormData(addForm);
                const data = Object.fromEntries(formData.entries());
                const status = addForm.querySelector('.form-status');

                const res = await fetch('/api/styles', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });

                if (res.ok) {
                    status.style.color = 'green';
                    status.textContent = 'Стиль добавлен!';
                    addForm.reset();
                    refreshAllAdminManagers();
                } else {
                    const result = await res.json();
                    status.style.color = 'red';
                    status.textContent = 'Ошибка: ' + result.message;
                }
            });

            container.querySelectorAll('.delete-btn').forEach(button => {
                button.addEventListener('click', async (e) => {
                    const id = e.target.dataset.id;
                    if (confirm('Вы уверены, что хотите удалить этот стиль?')) {
                        const res = await fetch(`/api/styles/${id}`, { method: 'DELETE' });
                        if (res.ok) {
                            refreshAllAdminManagers();
                        } else {
                            alert('Ошибка при удалении стиля.');
                        }
                    }
                });
            });

        } catch (error) {
            container.innerHTML = '<p>Не удалось загрузить стили.</p>';
            console.error(error);
        }
    };
    await fetchAndRenderStyles();
};