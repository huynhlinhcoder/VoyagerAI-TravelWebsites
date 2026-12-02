export const toastEvent = new EventTarget();

export const showToast = ({ title, message, type = 'info', duration = 4000 }) => {
  toastEvent.dispatchEvent(
    new CustomEvent('voyager-toast', {
      detail: { title, message, type, duration },
    })
  );
};
