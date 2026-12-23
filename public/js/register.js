import { api } from './api.js';
import { handleForm } from './form.js';

handleForm(document.querySelector('#register-form'), {
  validate({ elements: { password, confirm } }) {
    if (password.value !== confirm.value) return [confirm, 'Las contraseñas no coinciden.'];
  },
  async submit({ elements }) {
    const { position } = await api('/register', {
      body: {
        name: elements.name.value,
        email: elements.email.value,
        password: elements.password.value,
      },
    });
    document.querySelector('#position').textContent = `#${position}`;
    document.querySelector('#register').hidden = true;
    const success = document.querySelector('#success');
    success.hidden = false;
    success.focus();
  },
});
