(ns hotel-scoring-service.core
  (:require [ring.adapter.jetty :as jetty]
            [ring.middleware.json :refer [wrap-json-body wrap-json-response]]
            [ring.middleware.cors :refer [wrap-cors]]
            [compojure.core :refer [defroutes GET POST]]
            [compojure.route :as route]
            [hotel-scoring-service.scoring :as scoring])
  (:gen-class))

;; Serwer HTTP mikroserwisu — definiuje endpointy REST i uruchamia Jetty na porcie 3001.

(defn- handle-recommend
  "POST /api/score
   Body: {:hotels [...] :preferences {...} :topN N}"
  [request]
  (let [{:keys [hotels preferences topN]} (:body request)
        top-n (or topN 5)]
    (if (or (nil? hotels) (empty? hotels))
      {:status 400 :body {:error "Brak hoteli do oceny"}}
      {:status 200
       :body {:recommendations (scoring/recommend hotels
                                                  (or preferences {})
                                                  top-n)
              :total (count hotels)
              :returned (min top-n (count hotels))}})))

;; Definicja tras: GET /health i POST /api/score.
(defroutes app-routes
  (GET  "/health"    []      {:status 200 :body {:status "OK"
                                                 :service "hotel-scoring"
                                                 :version "0.1.0"}})
  (POST "/api/score" request (handle-recommend request))
  (route/not-found {:status 404 :body {:error "Not found"}}))

;; Middleware stack: JSON body parser, JSON response, CORS dla wszystkich origin.
(def app
  (-> app-routes
      (wrap-json-body {:keywords? true})
      wrap-json-response
      (wrap-cors :access-control-allow-origin [#".*"]
                 :access-control-allow-methods [:get :post :options]
                 :access-control-allow-headers ["Content-Type"])))

(defn -main
  "Uruchamia serwer Jetty na porcie 3001."
  [& _args]
  (let [port 3001]
    (println (str "[hotel-scoring] Server running on http://localhost:" port))
    (println "[hotel-scoring] POST /api/score  -  Silnik scoringowy")
    (println "[hotel-scoring] GET  /health     -  Health check")
    (jetty/run-jetty app {:port port :join? false})))