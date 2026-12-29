const MessengerButton = () => {
  return (
    <a
      href="https://m.me/61552255512101"
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-[9.25rem] md:bottom-24 right-3 md:right-8 w-10 h-10 md:w-12 md:h-12 bg-[#0084FF] text-white rounded-full shadow-lg flex items-center justify-center z-40 hover:scale-110 transition-transform duration-300"
      aria-label="ติดต่อผ่าน Messenger"
    >
      <i className="fa-brands fa-facebook-messenger text-xl md:text-2xl" />
    </a>
  );
};

export default MessengerButton;
