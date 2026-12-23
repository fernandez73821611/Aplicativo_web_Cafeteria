import { api, session } from './api.js';
import { handleForm } from './form.js';

handleForm(document.querySelector('#login-form'), {
  async submit({ elements }) {
    const { token } = await api('/login', {
      body: { email: elements.email.value, password: elements.password.value },
    });
    session.set(token);
    location.assign('/dashboard.html');
  },
});
