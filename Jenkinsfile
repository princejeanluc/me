// Déploiement de princejeanluc.work : déclenché par le webhook GitHub sur main.
pipeline {
  agent any
  options { disableConcurrentBuilds(); timeout(time: 20, unit: 'MINUTES') }
  triggers { githubPush() }
  // Secrets : un credential « Secret text » par valeur, dans Jenkins uniquement (masqués dans les journaux).
  environment {
    ADMIN_EMAIL         = credentials('site-admin-email')
    ADMIN_PASSWORD_HASH = credentials('site-admin-password-hash')
    ADMIN_TOTP_SECRET   = credentials('site-admin-totp-secret')
    GARAGE_RPC_SECRET   = credentials('garage-rpc-secret')
    GARAGE_ADMIN_TOKEN  = credentials('garage-admin-token')
    S3_ACCESS_KEY       = credentials('site-s3-access-key')
    S3_SECRET_KEY       = credentials('site-s3-secret-key')
    SMTP_USER           = credentials('site-smtp-user')
    SMTP_PASSWORD       = credentials('site-smtp-password')
    TURNSTILE_SITE_KEY  = credentials('site-turnstile-site-key')
    TURNSTILE_SECRET_KEY = credentials('site-turnstile-secret-key')
    UMAMI_APP_SECRET    = credentials('umami-app-secret')
    UMAMI_DB_PASSWORD   = credentials('umami-db-password')
    UMAMI_USER          = credentials('site-umami-user')
    UMAMI_PASSWORD      = credentials('site-umami-password')
    UMAMI_WEBSITE_ID    = credentials('site-umami-website-id')
  }
  stages {
    stage('Construire l’image') {
      steps { sh 'docker compose -p site-jln build --pull' }
    }
    stage('Déployer') {
      steps { sh 'docker compose -p site-jln up -d --remove-orphans' }
    }
    stage('Vérifier') {
      steps {
        sh '''
          for i in $(seq 1 20); do
            s=$(docker inspect -f '{{.State.Health.Status}}' site-jln 2>/dev/null || echo none)
            [ "$s" = healthy ] && exit 0
            sleep 3
          done
          echo "Le conteneur n'est pas sain"; docker logs --tail 50 site-jln; exit 1
        '''
      }
    }
  }
  post { always { sh 'docker image prune -f || true' } }
}
