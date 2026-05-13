(ns hotel-scoring-service.scoring-test
  (:require [clojure.test :refer [deftest is testing]]
            [hotel-scoring-service.scoring :as s]))

;; Testy jednostkowe silnika scoringowego — sprawdzają gwiazdki, udogodnienia i pełny pipeline.

;; Przykładowe dane testowe: 3 hotele o różnych cenach, gwiazdkach i udogodnieniach.
(def sample-hotels
  [{:id 1 :name "Hotel A" :stars 5 :min-price 500.0
    :amenities ["WiFi" "Basen"] :reservations-count 20 :city-id 1}
   {:id 2 :name "Hotel B" :stars 3 :min-price 200.0
    :amenities ["WiFi"] :reservations-count 5 :city-id 2}
   {:id 3 :name "Hotel C" :stars 4 :min-price 350.0
    :amenities ["WiFi" "Parking" "Basen"] :reservations-count 12 :city-id 1}])

(deftest test-score-by-stars
  (is (= 1.0 (s/score-by-stars {:stars 5})))
  (is (= 0.6 (s/score-by-stars {:stars 3}))))

(deftest test-score-by-amenities
  (testing "Pełne dopasowanie"
    (is (= 1.0 (s/score-by-amenities {:amenities ["WiFi"]} ["WiFi"]))))
  (testing "Brak dopasowania"
    (is (= 0.0 (s/score-by-amenities {:amenities ["WiFi"]} ["Basen"])))))

(deftest test-recommend
  (let [prefs {:preferred-amenities ["WiFi" "Basen"]
               :user-cities [1]}
        result (s/recommend sample-hotels prefs 3)]
    (is (= 3 (count result)))
    (is (= 1 (:id (first result))))))  ;; Hotel A powinien być najwyżej