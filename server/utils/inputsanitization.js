module.exports = {
    sanitizeLoginInput(input) {
      if (typeof input !== "string") return "";
  
      // Trim whitespace
      input = input.trim();
  
      // Remove HTML/<script> injections
      input = input.replace(/<[^>]*>?/gm, "");
  
      // Prevent overly long input (defense against DoS)
      if (input.length > 100) input = input.slice(0, 100);
  
      return input;
    },
  
    isValidEmail(email) {
      if (typeof email !== "string") return false;
      const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // safe email regex
      return re.test(email);
    },
  
    isValidUsername(username) {
      // letters, numbers, periods, underscores — up to you
      return /^[A-Za-z0-9._-]{3,30}$/.test(username);
    }
  };
  