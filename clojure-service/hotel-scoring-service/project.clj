(defproject hotel-scoring-service "0.1.0"
  :description "HotelBook - Silnik scoringowy/rekomendacyjny hoteli (Clojure)"
  :url "http://localhost:3001"
  :license {:name "MIT"}
  :dependencies [[org.clojure/clojure "1.12.0"]
                 [ring/ring-core "1.12.2"]
                 [ring/ring-jetty-adapter "1.12.2"]
                 [ring/ring-json "0.5.1"]
                 [ring-cors "0.1.13"]
                 [compojure "1.7.1"]
                 [cheshire "5.13.0"]]
  :main ^:skip-aot hotel-scoring-service.core
  :target-path "target/%s"
  :profiles {:uberjar {:aot :all
                       :jvm-opts ["-Dclojure.compiler.direct-linking=true"]}}
  :repl-options {:init-ns hotel-scoring-service.core})