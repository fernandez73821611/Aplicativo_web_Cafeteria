// Valida, evita envíos dobles y muestra los errores junto al botón.
// `validate(form)` devuelve [campo, mensaje] si hay un error, o undefined.
export function handleForm(form, { validate, submit }) {
  const message = form.querySelector('.message');
  const button = form.querySelector('[type="submit"]');

  function showError(text, field) {
    message.textContent = text;
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      field.focus();
    }
  }

  function firstError() {
    for (const field of form.querySelectorAll('input')) {
      const label = field.labels[0].textContent;
      if (!field.value.trim()) return [field, `Completa el campo «${label}».`];
      if (field.validity.typeMismatch) return [field, 'Escribe un email válido, como nombre@correo.com.'];
    }
    return validate?.(form);
  }

  form.addEventListener('input', (event) => event.target.removeAttribute('aria-invalid'));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    message.textContent = '';
    form.querySelectorAll('[aria-invalid]').forEach((f) => f.removeAttribute('aria-invalid'));

    const error = firstError();
    if (error) return showError(error[1], error[0]);

    button.disabled = true;
    try {
      await submit(form);
    } catch (err) {
      showError(err.message);
    } finally {
      button.disabled = false;
    }
  });
}
