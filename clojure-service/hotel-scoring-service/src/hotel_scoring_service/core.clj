(ns hotel-scoring-service.core
  (:require [ring.adapter.jetty :as jetty]
            [ring.middleware.json :refer [wrap-json-body wrap-json-response]]
            [ring.middleware.cors :refer [wrap-cors]]
            [compojure.core :refer [defroutes GET POST]]
            [compojure.route :as route])
  (:gen-class))

(defroutes app-routes
  (GET "/health" [] {:status 200 :body {:status "OK" :service "hotel-scoring"}})
  (route/not-found {:status 404 :body {:error "Not found"}}))

(def app
  (-> app-routes
      (wrap-json-body {:keywords? true})
      wrap-json-response
      (wrap-cors :access-control-allow-origin [#".*"]
                 :access-control-allow-methods [:get :post])))

(defn -main [& _args]
  (let [port 3001]
    (println (str "[hotel-scoring] Server running on http://localhost:" port))
    (jetty/run-jetty app {:port port :join? false})))