export const environment = {
  production: true,
  // Remplacé au démarrage du conteneur par cardAngular.dockerfile.
  // Par défaut Docker injecte /api pour passer par le proxy nginx vers app:8080.
  apiUrl: 'API_URL_PLACEHOLDER'
};
