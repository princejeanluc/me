// Déploiement de princejeanluc.work : déclenché par le webhook GitHub sur main.
pipeline {
  agent any
  options { disableConcurrentBuilds(); timeout(time: 20, unit: 'MINUTES') }
  triggers { githubPush() }
  stages {
    stage('Construire l’image') {
      steps {
        withCredentials([file(credentialsId: 'site-jln-env', variable: 'SITE_ENV_FILE')]) {
          sh 'docker compose -p site-jln build --pull'
        }
      }
    }
    stage('Déployer') {
      steps {
        // Secrets : fichier secret « site-jln-env » dans les credentials Jenkins.
        withCredentials([file(credentialsId: 'site-jln-env', variable: 'SITE_ENV_FILE')]) {
          sh 'docker compose -p site-jln up -d --remove-orphans'
        }
      }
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
